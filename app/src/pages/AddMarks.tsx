import { Link } from 'react-router-dom';
import { Header } from '../components/Header';
import { gradeLabel } from '../lib/insights';
import { useStore } from '../lib/store';

export default function AddMarks() {
  const { learner, years, avgs } = useStore();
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
            {y.school_name && <span className="muted small">{y.school_name}</span>}</div>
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
