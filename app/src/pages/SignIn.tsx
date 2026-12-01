import { useState, type FormEvent } from 'react';
import { neon } from '../lib/neon';
import { codeFromUrl, savePendingSignup } from '../lib/join';
import { Segmented } from '../components/Segmented';

export default function SignIn() {
  const invite = codeFromUrl();
  const [mode, setMode] = useState<'in' | 'up'>(invite ? 'up' : 'in');
  const [role, setRole] = useState<'parent' | 'learner'>(invite ? 'learner' : 'parent');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email'));
    const password = String(f.get('password'));
    setBusy(true);
    setError('');
    if (mode === 'up') savePendingSignup({ role, code: String(f.get('code') ?? '').toUpperCase() });
    setNotice('');
    try {
      const res =
        mode === 'up'
          ? await neon.auth.signUp.email({ email, password, name: String(f.get('name')) })
          : await neon.auth.signIn.email({ email, password });
      console.log('auth response', res);
      if (res.error) setError(res.error.message || `Something went wrong (${res.error.status ?? 'no status'}).`);
      else if (mode === 'up') {
        // If email verification is on, no session starts until the link is clicked. If it is off,
        // the app switches to the signed-in screen by itself and this message is never seen.
        setNotice('Account created. If you do not land on the home screen, check your email for a verification link, then sign in.');
        setMode('in');
      }
    } catch (err) {
      console.error(err);
      setError(`Could not reach the sign-in service: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h1>My School Journey</h1>
      <p className="muted">The story of your school years, in one place.</p>
      {mode === 'up' && (
        <>
          <Segmented label="Account type" value={role} onChange={setRole}
                     options={[{ id: 'parent', label: "I'm a parent" }, { id: 'learner', label: "I'm a learner" }]} />
          <label>Your name<input name="name" required autoComplete="name" /></label>
          {role === 'learner' && (
            <label>Invite code from your parent
              <input name="code" required defaultValue={invite} maxLength={9} autoCapitalize="characters" autoComplete="off" />
            </label>
          )}
        </>
      )}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password
        <input name="password" type="password" required minLength={8}
               autoComplete={mode === 'up' ? 'new-password' : 'current-password'} />
      </label>
      {notice && <p className="muted">{notice}</p>}
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>{mode === 'up' ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
        {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}
      </button>
    </form>
  );
}
