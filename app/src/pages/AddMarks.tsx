import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { deleteEnrolment, updateEnrolment } from '../lib/api';
import { Header } from '../components/Header';
import { GRADES, gradeLabel } from '../lib/insights';
import { useStore } from '../lib/store';

export default function AddMarks() {
  const { me, learner, years, avgs, reload } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  async function remove(id: string, label: string) {
    if (!window.confirm(`Remove ${label}? All marks entered for that year are deleted too. This cannot be undone.`)) return;
    try { await deleteEnrolment(id); setEditing(null); setError(''); await reload(); } catch (err) { setError((err as Error).message); }
  }
  async function save(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await updateEnrolment(id, Number(f.get('year')), Number(f.get('grade')), String(f.get('school') ?? '').trim());
      setEditing(null); setError(''); await reload();
    } catch (err) { setError((err as Error).message); }
  }
  if (!learner) return <><Header title="Add marks" /><p className="muted">Add a learner first.</p></>;
  const newest = [...years].sort((a, b) => b.calendar_year - a.calendar_year);
  return (
    <>
      <Header title="Add marks" />
      <p className="muted">Pick a year and a term for {learner.first_name}. A tick means marks are saved.</p>
      {newest.length === 0 && <p className="muted">Add a school year on the Journey screen first.</p>}
      {newest.map((y) => (
        <section className="card" key={y.id}>
          <div className="between"><h3>{gradeLabel(y.grade)} · {y.calendar_year}</h3>
            {y.school_name && <span className="muted small">{y.school_name}</span>}
            <button type="button" className="link" onClick={() => { setEditing(editing === y.id ? null : y.id); setError(''); }}>
              {editing === y.id ? 'Cancel' : 'Edit year'}</button></div>
          {editing === y.id && (
            <form className="stack" onSubmit={(e) => save(e, y.id)}>
              <label>Year<input name="year" type="number" required defaultValue={y.calendar_year} /></label>
              <label>Grade<select name="grade" defaultValue={y.grade}>
                {[...GRADES].reverse().map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select></label>
              <label>School (optional)<input name="school" defaultValue={y.school_name ?? ''} maxLength={80} /></label>
              {error && <p className="error">{error}</p>}
              <button className="primary">Save</button>
              <p className="muted small">Marks already entered stay with this school year.</p>
              {me.role === 'parent' && (
                <button type="button" className="danger" onClick={() => remove(y.id, `${gradeLabel(y.grade)} · ${y.calendar_year}`)}>Remove this year</button>
              )}
            </form>
          )}
          <div className="terms">
            {[1, 2, 3, 4].map((t) => {
              const done = avgs.some((a) => a.calendar_year === y.calendar_year && a.term === t);
              return <Link key={t} className={`chip ${done ? 'done' : ''}`} to={`/marks/${y.id}/${t}`}>Term {t}</Link>;
            })}
          </div>
        </section>
      ))}
    </>
  );
}
