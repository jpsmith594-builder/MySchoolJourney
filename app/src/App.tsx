import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { configured, neon } from './lib/neon';
import { ensureProfile } from './lib/api';
import SignIn from './pages/SignIn';
import Home from './pages/Home';
import LearnerPage from './pages/LearnerPage';
import MarksPage from './pages/MarksPage';

export type Me = { id: string; name: string };

function Shell({ me }: { me: Me }) {
  return (
    <>
      <header className="top">
        <Link to="/" className="brand">My School Journey</Link>
        <button className="link" onClick={() => neon.auth.signOut()}>Sign out</button>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home me={me} />} />
          <Route path="/learner/:id" element={<LearnerPage />} />
          <Route path="/learner/:id/marks/:enrolmentId/:term" element={<MarksPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}

function Gate() {
  const session = neon.auth.useSession();
  const user = session.data?.user;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { setReady(false); return; }
    ensureProfile(user.id, user.name ?? '').then(() => setReady(true), (e) => setError(e.message));
  }, [user?.id]);

  if (session.isPending) return <p className="center muted">Loading…</p>;
  if (!user) return <SignIn />;
  if (error) return <p className="center error">Could not set up your profile: {error}</p>;
  if (!ready) return <p className="center muted">Setting things up…</p>;
  return <Shell me={{ id: user.id, name: user.name ?? '' }} />;
}

export default function App() {
  if (!configured) {
    return (
      <p className="center">
        Not connected yet. Copy <code>.env.example</code> to <code>.env.local</code>, fill in the two Neon
        addresses, and restart.
      </p>
    );
  }
  return <BrowserRouter><Gate /></BrowserRouter>;
}
