import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Me } from '../App';
import { addLearner, listLearners } from '../lib/api';
import type { Learner } from '../lib/types';

export default function Home({ me }: { me: Me }) {
  const [learners, setLearners] = useState<Learner[] | null>(null);
  const [error, setError] = useState('');

  const load = () => listLearners().then(setLearners, (e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get('name')).trim();
    if (!name) return;
    try { await addLearner(name, me.id); form.reset(); await load(); }
    catch (err) { setError((err as Error).message); }
  }

  return (
    <>
      <h1>Hi {me.name.split(' ')[0] || 'there'}</h1>
      {error && <p className="error">{error}</p>}
      {learners === null ? <p className="muted">Loading…</p> : learners.length === 0 ? (
        <p className="muted">Add your first learner to start their story.</p>
      ) : (
        <ul className="list">
          {learners.map((l) => (
            <li key={l.id}><Link to={`/learner/${l.id}`}>{l.first_name}<span>›</span></Link></li>
          ))}
        </ul>
      )}
      <form className="card" onSubmit={add}>
        <label>Learner's first name<input name="name" required maxLength={40} /></label>
        <button className="primary">Add learner</button>
        <p className="muted small">First name only. We never ask for a surname, ID number or birth date.</p>
      </form>
    </>
  );
}
