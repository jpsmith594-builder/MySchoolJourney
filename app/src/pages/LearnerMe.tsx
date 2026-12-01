import { Link } from 'react-router-dom';
import { Header } from '../components/Header';
import { setShareExtramurals } from '../lib/api';
import { neon } from '../lib/neon';
import { useStore } from '../lib/store';

// A learner's own page: what their parents can see, and sign out.
export default function LearnerMe() {
  const { me, learner, reloadLearners } = useStore();
  if (!learner) return null;
  const share = learner.share_extramurals;
  return (
    <>
      <Header title="Me" />
      <section className="card tight">
        <h3 className="padb">What your parents see</h3>
        <div className="shrow"><span>Marks and trends</span><span className="pill teal">Always shared</span></div>
        <div className="shrow"><span>Extramurals</span><span className={`pill ${share ? 'teal' : 'sand'}`}>{share ? 'Shared' : 'Kept private'}</span></div>
        <div className="shrow"><span>Private journal notes</span><span className="pill sand">Kept private</span></div>
        <button onClick={async () => { await setShareExtramurals(learner.id, !share); await reloadLearners(); }}>
          {share ? 'Keep my extramurals private' : 'Share my extramurals with my parents'}
        </button>
        <p className="muted small">Marks are always visible to your parents, so the story stays honest. You can fix a mistake, and the change is recorded.</p>
      </section>
      <section className="card tight">
        <Link to="/extramurals" className="linkrow"><span>Extramurals and goals</span><span>›</span></Link>
        <Link to="/careers" className="linkrow"><span>Career pointers</span><span>›</span></Link>
      </section>
      <section className="card">
        <h3>Signed in as</h3>
        <p className="body">{me.name || 'You'}</p>
        <button onClick={() => neon.auth.signOut()}>Sign out</button>
      </section>
    </>
  );
}
