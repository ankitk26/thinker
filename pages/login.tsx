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

const authErrorSchema = z.object({
  message: z.string().optional(),
  code: z.string().optional(),
  status: z.number().optional(),
});

type AuthError = z.infer<typeof authErrorSchema>;

const FALLBACK_ERROR = "That didn't work. Check your email and password and try again.";

// Dev-only sign-in shortcut. The credentials come from the local .env
// (VITE_DEV_LOGIN_*), never from code, so nothing ships in the production
// bundle. The button only appears when both values are set.
const devCredentials =
  import.meta.env.DEV &&
  import.meta.env.VITE_DEV_LOGIN_EMAIL &&
  import.meta.env.VITE_DEV_LOGIN_PASSWORD
    ? {
        email: import.meta.env.VITE_DEV_LOGIN_EMAIL,
        password: import.meta.env.VITE_DEV_LOGIN_PASSWORD,
      }
    : null;

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function runAuth(action: "signin" | "signup" | "dev") {
    setPending(true);
    setError(null);

    try {
      if (action === "dev" && devCredentials) {
        // Local DB resets wipe the dev account. Sign up first and ignore the
        // "already exists" error so the shortcut always works in dev.
        try {
          await auth.signUp.email({
            email: devCredentials.email,
            password: devCredentials.password,
            name: devCredentials.email.split("@")[0],
          });
        } catch {
          // The sign-in below reports the real error, if any.
        }
      }

      const result =
        action === "dev" && devCredentials
          ? await auth.signIn.email(devCredentials)
          : action === "signin"
            ? await auth.signIn.email({ email, password })
            : await auth.signUp.email({ email, password, name: name || email.split("@")[0] });

      const parsed = z.object({ error: authErrorSchema.nullable().optional() }).safeParse(result);
      const failure = parsed.success ? (parsed.data.error ?? null) : null;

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

  function submit(event: React.FormEvent) {
    event.preventDefault();
    void runAuth(mode);
  }

  function devLogin() {
    void runAuth("dev");
  }

  return (
    <div className="flex min-h-svh items-start justify-center bg-background px-4 pb-12 pt-16 text-foreground sm:pt-24">
      <div className="flex w-full max-w-sm flex-col items-center gap-8">
        <p className="font-heading text-4xl font-bold tracking-tight">
          Thinker<span className="text-primary">.</span>
        </p>

        <Card className="w-full">
          <CardHeader>
            <CardTitle>{mode === "signin" ? "Welcome back" : "Start your log"}</CardTitle>
            <CardDescription>
              {mode === "signin"
                ? "Sign in to keep your streak honest."
                : "Create your daily puzzle log."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <ToggleGroup
              value={[mode]}
              onValueChange={(value) => {
                if (value[0] === "signin" || value[0] === "signup") {
                  setMode(value[0]);
                  setError(null);
                }
              }}
              deselectable={false}
              variant="outline"
              className="w-full"
              aria-label="Authentication mode"
            >
              <ToggleGroupItem
                value="signin"
                className="h-9 flex-1 data-[pressed]:border-primary/40! data-[pressed]:bg-primary/15! data-[pressed]:text-primary! data-[pressed]:hover:bg-primary/20! sm:h-8"
              >
                Sign in
              </ToggleGroupItem>
              <ToggleGroupItem
                value="signup"
                className="h-9 flex-1 data-[pressed]:border-primary/40! data-[pressed]:bg-primary/15! data-[pressed]:text-primary! data-[pressed]:hover:bg-primary/20! sm:h-8"
              >
                Create account
              </ToggleGroupItem>
            </ToggleGroup>

            <form onSubmit={submit}>
              <FieldGroup>
                {mode === "signup" && (
                  <Field>
                    <FieldLabel>Name</FieldLabel>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      placeholder="Ada"
                      className="h-9 sm:h-8"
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
                    className="h-9 sm:h-8"
                  />
                </Field>
                <Field>
                  <FieldLabel>Password</FieldLabel>
                  <PasswordInput
                    value={password}
                    required
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    onValueChange={(value) => setPassword(value)}
                    className="flex h-9 w-full items-center gap-1 rounded-lg border border-input px-2.5 py-1 text-base shadow-xs transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 sm:h-8 md:text-sm"
                  >
                    <PasswordInputControl
                      placeholder="At least 8 characters"
                      className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
                    />
                    <PasswordInputToggle
                      className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label="Show password"
                    >
                      {(state) => (state.visible ? <EyeSlash size={16} /> : <Eye size={16} />)}
                    </PasswordInputToggle>
                  </PasswordInput>
                </Field>
                {error && <FieldError>{error}</FieldError>}
                <Button type="submit" className="h-9 w-full sm:h-8" disabled={pending}>
                  {pending ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
                </Button>
              </FieldGroup>
            </form>

            {devCredentials && (
              <div className="flex flex-col gap-3">
                <Separator />
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 w-full sm:h-8"
                  onClick={devLogin}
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
