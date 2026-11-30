import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { allMarks, listEnrolments, listLearners, termAverages } from './api';
import type { Enrolment, Learner, Mark, TermAverage } from './types';

export type Me = { id: string; name: string };
type Ctx = {
  me: Me;
  learners: Learner[] | null;
  learner: Learner | null;
  setLearnerId: (id: string) => void;
  years: Enrolment[];
  avgs: TermAverage[];
  marks: Mark[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  reloadLearners: () => Promise<void>;
};

const StoreContext = createContext<Ctx | null>(null);
export const useStore = () => {
  const c = useContext(StoreContext);
  if (!c) throw new Error('useStore outside provider');
  return c;
};

const KEY = 'msj.learner';
const remembered = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

export function StoreProvider({ me, children }: { me: Me; children: ReactNode }) {
  const [learners, setLearners] = useState<Learner[] | null>(null);
  const [learnerId, setId] = useState<string | null>(remembered());
  const [years, setYears] = useState<Enrolment[]>([]);
  const [avgs, setAvgs] = useState<TermAverage[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reloadLearners = useCallback(async () => {
    try { setLearners(await listLearners()); } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { reloadLearners(); }, [reloadLearners]);

  const learner = useMemo(
    () => learners?.find((l) => l.id === learnerId) ?? learners?.[0] ?? null,
    [learners, learnerId],
  );

  const reload = useCallback(async () => {
    if (!learner) { setYears([]); setAvgs([]); setMarks([]); setLoading(false); return; }
    setLoading(true);
    try {
      const [y, a, m] = await Promise.all([listEnrolments(learner.id), termAverages(learner.id), allMarks(learner.id)]);
      setYears(y); setAvgs(a); setMarks(m); setError('');
    } catch (e) { setError((e as Error).message); }
    setLoading(false);
  }, [learner?.id]);
  useEffect(() => { if (learners !== null) reload(); }, [learners, reload]);

  const setLearnerId = (id: string) => {
    setId(id);
    try { localStorage.setItem(KEY, id); } catch { /* private mode: fine */ }
  };

  return (
    <StoreContext.Provider value={{ me, learners, learner, setLearnerId, years, avgs, marks, loading, error, reload, reloadLearners }}>
      {children}
    </StoreContext.Provider>
  );
}
