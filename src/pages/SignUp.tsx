import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Field, TextInput } from '../components/Field';
import { useAuth } from '../lib/auth';

export function SignUp() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    const res = await signUp(email, password, name);
    setBusy(false);
    if (res.ok) navigate('/onboarding');
    else setError(res.error ?? 'Could not create account.');
  }

  return (
    <section className="auth">
      <form className="card auth__card" onSubmit={onSubmit} noValidate>
        <h1>Create your driver account</h1>
        <p className="muted">Start your onboarding. You can save progress and return anytime.</p>

        {error && <div className="alert alert--error" role="alert">{error}</div>}

        <Field label="Full name" required>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </Field>
        <Field label="Email" required>
          <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Password" required hint="At least 8 characters.">
          <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
        </Field>
        <Field label="Confirm password" required>
          <TextInput type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
        </Field>

        <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
        <p className="auth__alt">
          Already registered? <Link to="/signin">Sign in</Link>
        </p>
      </form>
    </section>
  );
}
