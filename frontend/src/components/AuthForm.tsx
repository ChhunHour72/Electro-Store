import { useState, type FormEvent } from "react";
import { api, type AuthResponse } from "../api";
import { Button, ErrorText, Input, SectionTitle } from "./ui";

type Props = {
  initialMode?: "login" | "register";
  allowRegister?: boolean;
  label?: string;
  loginTitle?: string;
  registerTitle?: string;
  hint?: string;
  onAuthenticated: (auth: AuthResponse) => void;
};

export function AuthForm({
  initialMode = "login",
  allowRegister = true,
  label = "Account",
  loginTitle = "Sign in",
  registerTitle = "Create account",
  hint,
  onAuthenticated,
}: Props) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const isRegister = allowRegister && mode === "register";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const auth = isRegister
        ? await api.register(name, email, password)
        : await api.login(email, password);
      setPassword("");
      onAuthenticated(auth);
    } catch (e) {
      setError(e);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <SectionTitle label={label}>{isRegister ? registerTitle : loginTitle}</SectionTitle>
        {allowRegister && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setMode(isRegister ? "login" : "register");
              setError(null);
            }}
          >
            {isRegister ? "Sign in" : "Register"}
          </Button>
        )}
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      {isRegister && (
        <Input
          aria-label="Name"
          placeholder="Full name"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      <Input
        aria-label="Email"
        placeholder={isRegister ? "Email address" : "Email or username"}
        type={isRegister ? "email" : "text"}
        autoComplete={isRegister ? "email" : "username"}
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Input
        aria-label="Password"
        placeholder={isRegister ? "Password (min 6 characters)" : "Password"}
        type="password"
        autoComplete={isRegister ? "new-password" : "current-password"}
        minLength={isRegister ? 6 : 1}
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Button type="submit" disabled={submitting} className="w-full">
        {submitting
          ? isRegister
            ? "Creating account…"
            : "Signing in…"
          : isRegister
            ? "Create account"
            : "Sign in"}
      </Button>
      {error !== null && <ErrorText error={error} />}
    </form>
  );
}
