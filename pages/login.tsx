import { useRouter } from "@void/react";
import { useState } from "react";
import { auth } from "void/client";
import { z } from "zod";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AppOverlays } from "../src/components/app-overlays";
import "./style.css";

const authErrorSchema = z.object({
  message: z.string().optional(),
  code: z.string().optional(),
  status: z.number().optional(),
});

type AuthError = z.infer<typeof authErrorSchema>;

type AuthResult = Awaited<ReturnType<typeof auth.signIn.email>>;

function parseAuthError(result: AuthResult): AuthError | null {
  const parsed = z.object({ error: authErrorSchema.nullable().optional() }).safeParse(result);

  return parsed.success ? (parsed.data.error ?? null) : null;
}

const FALLBACK_ERROR = "That didn't work. Check your email and password and try again.";

const DEV_EMAIL = "myselfankit51@gmail.com";
const DEV_PASSWORD = "test1234";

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

      const failure = parseAuthError(result);

      if (failure) {
        setError(friendly(failure));
        setPending(false);

        return;
      }

      await router.visit("/");
    } catch (error_) {
      const parsed = z.object({ message: z.string() }).safeParse(error_);
      setError(parsed.success ? parsed.data.message : FALLBACK_ERROR);
      setPending(false);
    }
  }

  async function devLogin() {
    setPending(true);
    setError(null);

    try {
      const result = await auth.signIn.email({ email: DEV_EMAIL, password: DEV_PASSWORD });
      const failure = parseAuthError(result);

      if (failure) {
        setError(friendly(failure));
        setPending(false);

        return;
      }

      await router.visit("/");
    } catch (error_) {
      const parsed = z.object({ message: z.string() }).safeParse(error_);
      setError(parsed.success ? parsed.data.message : FALLBACK_ERROR);
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 py-12 text-foreground">
      <AppOverlays />
      <div className="flex w-full max-w-4xl flex-col items-center gap-10 md:flex-row md:items-center">
        <section className="flex-1 space-y-3" aria-hidden="true">
          <p className="font-heading text-4xl font-bold tracking-tight">
            Thinker<span className="text-primary">.</span>
          </p>
          <p className="text-lg text-muted-foreground">
            Every puzzle you play,
            <br />
            one honest log.
          </p>
        </section>

        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>{mode === "signin" ? "Welcome back" : "Start your log"}</CardTitle>
            <CardDescription>
              {mode === "signin"
                ? "Sign in to keep your streak honest."
                : "An account for your daily puzzles. No feed, no noise — just your log."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <ToggleGroup
              value={[mode]}
              onValueChange={(value) => {
                if (value[0] === "signin" || value[0] === "signup") {
                  setMode(value[0]);
                }
              }}
              deselectable={false}
              variant="outline"
              className="w-full"
              aria-label="Authentication mode"
            >
              <ToggleGroupItem value="signin" className="flex-1">
                Sign in
              </ToggleGroupItem>
              <ToggleGroupItem value="signup" className="flex-1">
                Create account
              </ToggleGroupItem>
            </ToggleGroup>

            <form
              onSubmit={(event) => {
                void submit(event);
              }}
            >
              <FieldGroup>
                {mode === "signup" && (
                  <Field>
                    <FieldLabel>Name</FieldLabel>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      placeholder="Ada"
                    />
                  </Field>
                )}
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
                    className="flex h-8 w-full items-center gap-1 rounded-lg border border-input px-2.5 py-1 text-sm shadow-xs transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
                  >
                    <PasswordInputControl
                      placeholder="At least 8 characters"
                      className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
                    />
                    <PasswordInputToggle
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                      aria-label="Show password"
                    >
                      {(state) => (state.visible ? <EyeSlash size={14} /> : <Eye size={14} />)}
                    </PasswordInputToggle>
                  </PasswordInput>
                </Field>
                {error && <FieldError>{error}</FieldError>}
                <Button type="submit" className="w-full" disabled={pending}>
                  {pending ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
                </Button>
              </FieldGroup>
            </form>

            {import.meta.env.DEV && (
              <div className="flex flex-col gap-3">
                <Separator />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    void devLogin();
                  }}
                  disabled={pending}
                >
                  Admin login (dev)
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function friendly(error: AuthError): string {
  const message = error.message ?? "";
  const code = error.code ?? "";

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

  if (error.status !== undefined && error.status >= 500) {
    return "Something went wrong on our end. Try again in a moment.";
  }

  return message || FALLBACK_ERROR;
}
