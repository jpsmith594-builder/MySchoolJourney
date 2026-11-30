import { Header } from '../components/Header';
import { AddLearner } from '../components/AddLearner';
import { neon } from '../lib/neon';
import { useStore } from '../lib/store';

export default function Family() {
  const { me, learners, learner, setLearnerId } = useStore();
  return (
    <>
      <Header title="Family" />
      <section className="card">
        <h3>Learners</h3>
        {(learners ?? []).map((l) => (
          <button key={l.id} className={`pick ${l.id === learner?.id ? 'on' : ''}`} onClick={() => setLearnerId(l.id)}>
            {l.first_name}{l.id === learner?.id && <span className="pill teal">Showing</span>}
          </button>
        ))}
        {(learners ?? []).length === 0 && <p className="muted">No learners yet.</p>}
      </section>
      <AddLearner first={(learners ?? []).length === 0} />
      <section className="card">
        <h3>Signed in as</h3>
        <p className="body">{me.name || 'You'}</p>
        <button onClick={() => neon.auth.signOut()}>Sign out</button>
        <p className="muted small">Marks are visible to every guardian of a learner. They can be corrected but not hidden.</p>
      </section>
    </>
  );
}
