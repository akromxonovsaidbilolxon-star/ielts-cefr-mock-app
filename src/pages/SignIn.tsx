import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Field, TextInput } from '../components/Field';
import { useAuth } from '../lib/auth';

export function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await signIn(email, password);
    setBusy(false);
    if (res.ok) navigate('/dashboard');
    else setError(res.error ?? 'Could not sign in.');
  }

  return (
    <section className="auth">
      <form className="card auth__card" onSubmit={onSubmit} noValidate>
        <h1>Driver sign in</h1>
        <p className="muted">Welcome back. Continue where you left off.</p>

        {error && <div className="alert alert--error" role="alert">{error}</div>}

        <Field label="Email" required>
          <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Password" required>
          <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </Field>

        <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="auth__alt">
          New driver? <Link to="/signup">Create an account</Link>
        </p>
      </form>
    </section>
  );
}
