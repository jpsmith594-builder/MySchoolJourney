import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Nav } from './components/Nav';
import { configured, neon } from './lib/neon';
import { ensureProfile } from './lib/api';
import { StoreProvider, type Me } from './lib/store';
import SignIn from './pages/SignIn';
import Journey from './pages/Journey';
import Story from './pages/Story';
import Subject from './pages/Subject';
import AddMarks from './pages/AddMarks';
import MarksPage from './pages/MarksPage';
import Family from './pages/Family';
import Extramurals from './pages/Extramurals';
import Careers from './pages/Careers';

function Shell({ me }: { me: Me }) {
  return (
    <StoreProvider me={me}>
      <main>
        <Routes>
          <Route path="/" element={<Journey />} />
          <Route path="/story" element={<Story />} />
          <Route path="/subject/:subjectId" element={<Subject />} />
          <Route path="/add" element={<AddMarks />} />
          <Route path="/marks/:enrolmentId/:term" element={<MarksPage />} />
          <Route path="/family" element={<Family />} />
          <Route path="/extramurals" element={<Extramurals />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Nav />
    </StoreProvider>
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
