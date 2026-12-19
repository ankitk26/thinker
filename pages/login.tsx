import { useRouter } from "@void/react";
import { useState } from "react";
import { auth } from "void/client";
import { localDay } from "../src/lib/days";
import { Sprout } from "../src/components/sprout";
import "./style.css";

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
      // Better Auth's client resolves with { error } instead of throwing.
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
      <main className="login-body">
        <div className="login-card">
          <p className="login-kicker">{localDay()}</p>
          <h1 className="login-title">
            <Sprout className="brand-mark" /> Thinker
          </h1>
          <p className="login-sub">
            Your daily puzzle log. Keep every game you play in one place — and stamp each one when
            it&apos;s done.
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
              <label>
                <span>Name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="Ada"
                />
              </label>
            ) : null}
            <label>
              <span>Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                placeholder="At least 8 characters"
              />
            </label>

            {error ? (
              <p className="form-alert" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
              {pending ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

type AuthError = { message?: unknown; code?: unknown; status?: unknown };

/** Turns Better Auth's raw error payloads into sentences people can act on. */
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
