import { useState, type FormEvent } from 'react';
import { claimInvite } from '../lib/api';
import { clearPendingSignup, codeFromUrl, pendingSignup } from '../lib/join';
import { neon } from '../lib/neon';
import { useStore } from '../lib/store';

// Shown to a learner account that is not yet linked to a record: they enter the parent's code.
export default function Claim() {
  const { reloadLearners } = useStore();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const start = pendingSignup()?.code || codeFromUrl();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await claimInvite(String(new FormData(e.currentTarget).get('code')));
      clearPendingSignup();
      window.history.replaceState(null, '', window.location.pathname);
      await reloadLearners();
    } catch (err) {
      const m = (err as Error).message;
      setError(/invalid or expired/i.test(m) ? 'That code did not work. It may have been used or expired. Ask your parent for a new one.' : m);
    } finally { setBusy(false); }
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h1>Link your journey</h1>
      <p className="muted">Your parent creates a code on their Family screen. Enter it here to see your own school journey.</p>
      <label>Invite code
        <input name="code" required defaultValue={start} maxLength={9} autoCapitalize="characters" autoComplete="off" />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>Link my journey</button>
      <button type="button" className="link" onClick={() => neon.auth.signOut()}>Sign out</button>
    </form>
  );
}
