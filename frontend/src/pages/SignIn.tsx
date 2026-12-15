import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../auth/supabase";
import Field from "../forms/Field";

const WRONG = "Wrong email or password.";
const UNREACHABLE = "Could not reach the sign-in service. Try again.";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth
      .signInWithPassword({ email, password })
      .catch(() => ({ error: { code: "unreachable" } }));
    setBusy(false);
    if (error)
      setError(error.code === "invalid_credentials" ? WRONG : UNREACHABLE);
  }

  return (
    <div className="sign-in">
      <form className="panel stack" onSubmit={submit}>
        <div className="mark" aria-hidden="true">
          A
        </div>
        <h1>Sign in</h1>
        <Field label="Email">
          {(id) => (
            <input
              id={id}
              className="input"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          )}
        </Field>
        <Field label="Password">
          {(id) => (
            <input
              id={id}
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          )}
        </Field>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn primary" type="submit" disabled={busy}>
          Sign in
        </button>
      </form>
    </div>
  );
}
