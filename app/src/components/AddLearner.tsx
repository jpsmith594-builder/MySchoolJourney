import { useState, type FormEvent } from 'react';
import { addLearner } from '../lib/api';
import { useStore } from '../lib/store';

export function AddLearner({ first }: { first?: boolean }) {
  const { me, reloadLearners } = useStore();
  const [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get('name')).trim();
    if (!name) return;
    try { await addLearner(name, me.id); form.reset(); await reloadLearners(); }
    catch (err) { setError((err as Error).message); }
  }
  return (
    <form className="card" onSubmit={submit}>
      <h2>{first ? 'Add your first learner' : 'Add another learner'}</h2>
      <label>First name<input name="name" required maxLength={40} /></label>
      {error && <p className="error">{error}</p>}
      <button className="primary">Add learner</button>
      <p className="muted small">First name only. We never ask for a surname, ID number or birth date.</p>
    </form>
  );
}
