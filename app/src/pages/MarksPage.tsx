import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Header } from '../components/Header';
import { addExtraSubject, listEnrolments, loadTerm, saveTerm, subjectsForGrade } from '../lib/api';
import { useStore } from '../lib/store';
import type { Enrolment, MarkRow, Subject } from '../lib/types';

export default function MarksPage() {
  const { enrolmentId = '', term: termParam = '1' } = useParams();
  const term = Number(termParam);
  const navigate = useNavigate();
  const { learner, reload } = useStore();
  const id = learner?.id ?? '';
  const [enrolment, setEnrolment] = useState<Enrolment | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [rows, setRows] = useState<MarkRow[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const e = (await listEnrolments(id)).find((x) => x.id === enrolmentId);
        if (!e) throw new Error('School year not found');
        const subs = await subjectsForGrade(e.grade);
        setEnrolment(e); setSubjects(subs);
        setRows(await loadTerm(enrolmentId, term, subs));
        setLoaded(true);
      } catch (err) { setError((err as Error).message); }
    })();
  }, [id, enrolmentId, term]);

  const used = new Set(rows.map((r) => r.subject.id));
  const options = subjects.filter((s) => !used.has(s.id));
  const byCategory = options.reduce<Record<string, Subject[]>>((acc, s) => {
    (acc[s.category] ||= []).push(s);
    return acc;
  }, {});

  const setValue = (i: number, value: string) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, value } : row)));

  async function addOwn() {
    const name = window.prompt('Name of the extra subject')?.trim();
    if (!name) return;
    try {
      const s = await addExtraSubject(id, name);
      setSubjects((all) => [...all, s]);
      setRows((r) => [...r, { subject: s, value: '' }]);
    } catch (err) { setError((err as Error).message); }
  }

  async function save() {
    const bad = rows.find((r) => r.value.trim() !== '' && !(Number(r.value) >= 0 && Number(r.value) <= 100));
    if (bad) { setError(`${bad.subject.name}: enter a mark between 0 and 100.`); return; }
    setBusy(true); setError('');
    try { await saveTerm(id, enrolmentId, term, rows); await reload(); navigate('/story'); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }

  if (!enrolment) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  return (
    <>
      <Header title={`Term ${term} marks`} back="/add" />
      <p className="muted">{learner?.first_name} · {enrolment.calendar_year} · Grade {enrolment.grade}. Enter each mark as a percentage.</p>

      {loaded && rows.length === 0 && <p className="muted">No subjects yet. Pick them below.</p>}
      <div className="card">
        {rows.map((r, i) => (
          <label key={r.subject.id} className="mark">
            <span>{r.subject.name}</span>
            <input inputMode="decimal" placeholder="%" value={r.value} onChange={(e) => setValue(i, e.target.value)} />
          </label>
        ))}
        <label>Add a subject
          <select value="" onChange={(e) => {
            const s = subjects.find((x) => x.id === Number(e.target.value));
            if (s) setRows((cur) => [...cur, { subject: s, value: '' }]);
          }}>
            <option value="">Choose…</option>
            {Object.entries(byCategory).map(([cat, list]) => (
              <optgroup key={cat} label={cat.replace('_', ' ')}>
                {list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <button type="button" className="link" onClick={addOwn}>Not on the list? Add your own subject</button>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="primary wide" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save term'}</button>
      <p className="muted small">Blank marks are skipped. To correct a mark, change it and save again.</p>
    </>
  );
}
