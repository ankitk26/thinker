import { useRouter } from "@void/react";
import { useState } from "react";
import { auth } from "void/client";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import { localDay } from "../src/lib/days";
import { AppOverlays } from "../src/components/app-overlays";
import "./style.css";

type AuthError = { message?: unknown; code?: unknown; status?: unknown };

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const result =
        mode === "signin"
          ? await auth.signIn.email({ email, password })
          : await auth.signUp.email({ email, password, name: name || email.split("@")[0] });
      const failure = (result as { error?: AuthError | null } | undefined)?.error;
      if (failure) {
        setError(friendly(failure));
        setPending(false);
        return;
      }
      await router.visit("/");
    } catch (error_) {
      setError(pickMessage(error_));
      setPending(false);
    }
  }

  return (
    <div className="app-shell login-shell">
      <AppOverlays />
      <main className="login-body">
        <section className="login-hero" aria-hidden="true">
          <p className="login-brand">
            Thinker<span className="brand-dot">.</span>
          </p>
          <p className="login-line">
            Every puzzle you play,
            <br />
            one honest log.
          </p>
        </section>

        <section className="login-card">
          <p className="login-kicker">{localDay()}</p>
          <h1 className="login-title">{mode === "signin" ? "Welcome back" : "Start your log"}</h1>
          <p className="login-sub">
            {mode === "signin"
              ? "Sign in to keep your streak honest."
              : "An account for your daily puzzles. No feed, no noise — just your log."}
          </p>

          <div className="mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={mode === "signin" ? "is-active" : ""}
              onClick={() => setMode("signin")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={mode === "signup" ? "is-active" : ""}
              onClick={() => setMode("signup")}
            >
              Create account
            </button>
          </div>

          <form
            className="login-form"
            onSubmit={(event) => {
              void submit(event);
            }}
          >
            {mode === "signup" ? (
              <Field>
                <FieldLabel>Name</FieldLabel>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="Ada"
                />
              </Field>
            ) : null}
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
              />
            </Field>
            <Field>
              <FieldLabel>Password</FieldLabel>
              <PasswordInput
                value={password}
                required
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                onValueChange={(value) => setPassword(value)}
              >
                <PasswordInputControl placeholder="At least 8 characters" />
                <PasswordInputToggle className="password-toggle" aria-label="Show password">
                  {(state) => (state.visible ? <EyeSlash size={14} /> : <Eye size={14} />)}
                </PasswordInputToggle>
              </PasswordInput>
            </Field>

            {error ? (
              <p className="form-alert" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn btn-block" data-variant="solid" disabled={pending}>
              {pending ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}

function friendly(error: AuthError): string {
  const message = typeof error.message === "string" ? error.message : "";
  const code = typeof error.code === "string" ? error.code : "";

  if (code === "INVALID_EMAIL_OR_PASSWORD" || /invalid email or password/i.test(message)) {
    return "Wrong email or password. Try again, or create an account below.";
  }
  if (code === "USER_NOT_FOUND" || /user not found/i.test(message)) {
    return "No account with that email yet. Switch to “Create account” to sign up.";
  }
  if (/already (exists|registered|an account)/i.test(message) || code === "USER_ALREADY_EXISTS") {
    return "That email already has an account — sign in instead.";
  }
  if (/password/i.test(message) && /(8|short|length)/i.test(message)) {
    return "Password must be at least 8 characters.";
  }
  if (typeof error.status === "number" && error.status >= 500) {
    return "Something went wrong on our end. Try again in a moment.";
  }
  return message || "That didn't work. Check your email and password and try again.";
}

function pickMessage(err: unknown): string {
  if (err && typeof err === "object" && "message" in err) {
    const message = String((err as { message?: unknown }).message ?? "");
    if (message) {
      return message;
    }
  }
  return "That didn't work. Check your email and password and try again.";
}
