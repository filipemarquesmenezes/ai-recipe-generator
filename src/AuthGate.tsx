import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { backend } from "./backend";

type User = { id: string; email?: string | null };
type Mode = "signIn" | "signUp";

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Wrong email or password.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "An account with this email already exists.",
  PASSWORD_TOO_SHORT: "Use a longer password (at least 8 characters).",
  EMAIL_NOT_VERIFIED: "Confirm your email first: we've sent you the link again.",
};

function describe(error: { code?: string; status?: number; message?: string }) {
  if (error.status === 0) return "Can't reach the server. Check your connection and try again.";
  return (error.code && MESSAGES[error.code]) || "Something went wrong. Please try again.";
}

export function AuthGate({ children }: { children: (user: User, signOut: () => void) => ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<Mode>("signIn");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    backend()
      .auth.getSession()
      .then(({ data }) => setUser(data.session?.user ?? null))
      .finally(() => setChecking(false));
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signUp") {
        const { data, error } = await backend().auth.signUp.email({
          email,
          password,
          name: email,
          callbackURL: window.location.origin,
        });
        if (error) return setError(describe(error));
        if (data?.session) return setUser(data.session.user);
        setMode("signIn");
        setNotice("Check your email and open the link to confirm your account, then sign in.");
      } else {
        const { data, error } = await backend().auth.signIn.email({ email, password });
        if (error) return setError(describe(error));
        setUser(data?.session?.user ?? null);
      }
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    await backend().auth.signOut();
    setUser(null);
  };

  if (checking) return <p className="auth-status">Checking sign-in…</p>;
  if (user) return <>{children(user, signOut)}</>;

  return (
    <div className="auth-container">
      <h2>{mode === "signIn" ? "Sign in" : "Create account"}</h2>
      <form onSubmit={onSubmit} className="auth-form">
        <input name="email" type="email" placeholder="Email" autoComplete="email" required className="wide-input" />
        <input
          name="password"
          type="password"
          placeholder="Password"
          autoComplete={mode === "signIn" ? "current-password" : "new-password"}
          minLength={8}
          required
          className="wide-input"
        />
        <button type="submit" className="search-button" disabled={busy}>
          {busy ? "Please wait…" : mode === "signIn" ? "Sign in" : "Create account"}
        </button>
      </form>
      {notice && <p className="auth-notice">{notice}</p>}
      {error && <p className="auth-error">{error}</p>}
      <button
        type="button"
        className="link-button"
        onClick={() => {
          setMode(mode === "signIn" ? "signUp" : "signIn");
          setError("");
        }}
      >
        {mode === "signIn" ? "No account? Create one" : "Already have an account? Sign in"}
      </button>
    </div>
  );
}
