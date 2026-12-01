import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Nav } from './components/Nav';
import { configured, neon } from './lib/neon';
import { ensureProfile } from './lib/api';
import { StoreProvider, useStore, type Me } from './lib/store';
import Claim from './pages/Claim';
import LearnerMe from './pages/LearnerMe';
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
      <Routed />
    </StoreProvider>
  );
}

function Routed() {
  const { me, learners } = useStore();
  const isLearner = me.role === 'learner';
  // A learner account with no record yet enters the code their parent made.
  if (isLearner && learners !== null && learners.length === 0) return <main><Claim /></main>;
  return (
    <>
      <main>
        <Routes>
          <Route path="/" element={<Journey />} />
          <Route path="/story" element={<Story />} />
          <Route path="/subject/:subjectId" element={<Subject />} />
          <Route path="/add" element={<AddMarks />} />
          <Route path="/marks/:enrolmentId/:term" element={<MarksPage />} />
          <Route path="/family" element={isLearner ? <LearnerMe /> : <Family />} />
          <Route path="/extramurals" element={<Extramurals />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Nav />
    </>
  );
}

function Gate() {
  const session = neon.auth.useSession();
  const user = session.data?.user;
  const [role, setRole] = useState<Me['role'] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { setRole(null); return; }
    ensureProfile(user.id, user.name ?? '').then(setRole, (e) => setError(e.message));
  }, [user?.id]);

  if (session.isPending) return <p className="center muted">Loading…</p>;
  if (!user) return <SignIn />;
  if (error) return <p className="center error">Could not set up your profile: {error}</p>;
  if (!role) return <p className="center muted">Setting things up…</p>;
  return <Shell me={{ id: user.id, name: user.name ?? '', role }} />;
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
