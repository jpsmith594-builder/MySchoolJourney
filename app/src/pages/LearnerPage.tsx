import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StoryChart } from '../components/StoryChart';
import { addEnrolment, getLearner, listEnrolments, termAverages } from '../lib/api';
import type { Enrolment, Learner, TermAverage } from '../lib/types';

const gradeLabel = (g: number) => (g === 0 ? 'Grade R' : `Grade ${g}`);

export default function LearnerPage() {
  const { id = '' } = useParams();
  const [learner, setLearner] = useState<Learner | null>(null);
  const [years, setYears] = useState<Enrolment[]>([]);
  const [avgs, setAvgs] = useState<TermAverage[]>([]);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [l, e, a] = await Promise.all([getLearner(id), listEnrolments(id), termAverages(id)]);
      setLearner(l); setYears(e); setAvgs(a);
    } catch (err) { setError((err as Error).message); }
  };
  useEffect(() => { load(); }, [id]);

  const shown = useMemo(
    () => (filter === 'all' ? avgs : avgs.filter((r) => String(r.calendar_year) === filter)),
    [avgs, filter],
  );

  async function addYear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await addEnrolment(id, Number(f.get('year')), Number(f.get('grade')), String(f.get('school') ?? '').trim());
      form.reset(); await load();
    } catch (err) { setError((err as Error).message); }
  }

  if (error) return <p className="error">{error}</p>;
  if (!learner) return <p className="muted">Loading…</p>;

  const thisYear = new Date().getFullYear();
  return (
    <>
      <p><Link to="/">‹ All learners</Link></p>
      <h1>{learner.first_name}'s story</h1>

      <section className="card">
        <div className="row">
          <h2>Term averages</h2>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Show">
            <option value="all">All years</option>
            {years.map((y) => (
              <option key={y.id} value={y.calendar_year}>{y.calendar_year} · {gradeLabel(y.grade)}</option>
            ))}
          </select>
        </div>
        <StoryChart rows={shown} />
        <p className="legend"><span className="swatch bar" /> All subjects <span className="swatch dot" /> Without Life Orientation</p>
      </section>

      <h2>School years</h2>
      {years.length === 0 && <p className="muted">Add a school year, then enter the term marks.</p>}
      {[...years].reverse().map((y) => (
        <section className="card" key={y.id}>
          <h3>{y.calendar_year} · {gradeLabel(y.grade)}</h3>
          {y.school_name && <p className="muted small">{y.school_name}</p>}
          <div className="terms">
            {[1, 2, 3, 4].map((t) => (
              <Link key={t} className="chip" to={`/learner/${id}/marks/${y.id}/${t}`}>Term {t}</Link>
            ))}
          </div>
        </section>
      ))}

      <form className="card" onSubmit={addYear}>
        <h3>Add a school year</h3>
        <div className="two">
          <label>Year<input name="year" type="number" min={2000} max={2100} defaultValue={thisYear} required /></label>
          <label>Grade
            <select name="grade" defaultValue="8">
              {Array.from({ length: 13 }, (_, g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}
            </select>
          </label>
        </div>
        <label>School (optional)<input name="school" maxLength={80} /></label>
        <button className="primary">Add year</button>
      </form>
    </>
  );
}
