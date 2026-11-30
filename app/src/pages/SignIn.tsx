import { useState, type FormEvent } from 'react';
import { neon } from '../lib/neon';

export default function SignIn() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email'));
    const password = String(f.get('password'));
    setBusy(true);
    setError('');
    const res =
      mode === 'up'
        ? await neon.auth.signUp.email({ email, password, name: String(f.get('name')) })
        : await neon.auth.signIn.email({ email, password });
    setBusy(false);
    if (res.error) setError(res.error.message || 'Something went wrong. Try again.');
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h1>My School Journey</h1>
      <p className="muted">The story of your school years, in one place.</p>
      {mode === 'up' && (
        <label>Your name<input name="name" required autoComplete="name" /></label>
      )}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password
        <input name="password" type="password" required minLength={8}
               autoComplete={mode === 'up' ? 'new-password' : 'current-password'} />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>{mode === 'up' ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
        {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}
      </button>
    </form>
  );
}
