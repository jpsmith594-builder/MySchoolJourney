import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AddLearner } from '../components/AddLearner';
import { Header } from '../components/Header';
import { addEnrolment } from '../lib/api';
import { gradeLabel, latestPeriod, pct, ptsText, shortName, termBars } from '../lib/insights';
import { useStore } from '../lib/store';

const aheadNote = (g: number) => (g === 12 ? 'Matric year, still ahead' : g === 11 ? 'Subject choices matter most here' : 'Still ahead');
const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

export default function Journey() {
  const { learner, years, avgs, marks, loading, error, reload } = useStore();
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState('');

  if (!learner) return (<><Header title="Welcome" /><AddLearner first /></>);
  if (error) return (<><Header title={`${learner.first_name}'s journey`} /><p className="error">{error}</p></>);

  const newestFirst = [...years].sort((a, b) => b.calendar_year - a.calendar_year);
  const now = newestFirst[0];
  const next = now ? { year: now.calendar_year + 1, grade: Math.min(12, now.grade + 1) } : { year: new Date().getFullYear(), grade: 8 };
  const ahead = now ? [1, 2].map((n) => ({ year: now.calendar_year + n, grade: now.grade + n })).filter((a) => a.grade <= 12) : [];

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await addEnrolment(learner!.id, Number(f.get('year')), Number(f.get('grade')), String(f.get('school') ?? '').trim());
      setAdding(false); setFormError(''); await reload();
    } catch (err) { setFormError((err as Error).message); }
  }

  const yearInfo = (calendarYear: number) => {
    const a = avgs.filter((x) => x.calendar_year === calendarYear && x.average_percent !== null);
    const { bars } = termBars(marks, calendarYear);
    return { a, bars, average: mean(a.map((x) => Number(x.average_percent))) };
  };

  return (
    <>
      <Header title={`${learner.first_name}'s journey`}
        pill={now && <span className="pill teal">{gradeLabel(now.grade)} · {now.calendar_year}</span>} />
      {loading && <p className="muted">Loading…</p>}

      <div className="timeline">
        {[...ahead].reverse().map((a) => (
          <div className="tl" key={a.year}>
            <div className="rail"><span className="dot future" /></div>
            <div className="tcard future"><b>{gradeLabel(a.grade)} · {a.year}</b><span>{aheadNote(a.grade)}</span></div>
          </div>
        ))}

        {newestFirst.map((y, idx) => {
          const info = yearInfo(y.calendar_year);
          const isNow = idx === 0;
          const last = latestPeriod(info.a);
          const prev = last ? info.a.filter((x) => x.term < last.term).sort((p, q) => q.term - p.term)[0] : undefined;
          const lastAvg = last ? info.a.find((x) => x.term === last.term) : undefined;
          const top = info.bars[0];
          const low = info.bars.length >= 3 ? info.bars[info.bars.length - 1] : null;
          return (
            <div className="tl" key={y.id}>
              <div className="rail">{isNow ? <span className="dot here" /> : <span className="dot done"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" /></svg></span>}</div>
              {isNow ? (
                <div className="tcard now">
                  <div className="between"><b className="big-title">{gradeLabel(y.grade)} · {y.calendar_year}</b><span className="pill coral">You are here</span></div>
                  {lastAvg ? (
                    <div className="avgrow">
                      <span className="avg">{pct(lastAvg.average_percent)}</span>
                      <span className="muted small">Term {lastAvg.term} average</span>
                      {prev && <span className="pill teal push">{ptsText(Number(lastAvg.average_percent) - Number(prev.average_percent))} since Term {prev.term}</span>}
                    </div>
                  ) : <p className="muted small">No marks yet. Add Term 1 to start the story.</p>}
                  <div className="pills">
                    {top && <span className="pill teal">Strongest: {shortName(top.name)} {pct(top.value)}</span>}
                    {low && <span className="pill coral">Focus: {shortName(low.name)} {pct(low.value)}</span>}
                  </div>
                  <div className="terms">
                    {[1, 2, 3, 4].map((t) => (
                      <Link key={t} className={`chip ${info.a.some((x) => x.term === t) ? 'done' : ''}`} to={`/marks/${y.id}/${t}`}>T{t}</Link>
                    ))}
                  </div>
                </div>
              ) : (
                <Link to={`/add`} className="tcard past">
                  <div className="between"><b>{gradeLabel(y.grade)} · {y.calendar_year}</b>
                    <span className="muted small">{info.average === null ? 'No marks yet' : `Year average ${pct(info.average)}`}</span></div>
                  {top && <div className="pills"><span className="pill teal">Strongest: {shortName(top.name)} {pct(top.value)}</span></div>}
                </Link>
              )}
            </div>
          );
        })}

        <div className="tl">
          <div className="rail"><span className="dot start" /></div>
          <button className="tcard earlier" onClick={() => setAdding(true)}>
            <b>{newestFirst.length ? 'Add another school year' : 'Add your first school year'}</b>
            <span>{newestFirst.length ? 'Older years complete the story' : 'Pick the grade, then enter the term marks'}</span>
          </button>
        </div>
      </div>

      {adding && (
        <form className="card" onSubmit={add}>
          <h2>Add a school year</h2>
          <div className="two">
            <label>Year<input name="year" type="number" min={2000} max={2100} defaultValue={next.year} required /></label>
            <label>Grade
              <select name="grade" defaultValue={String(next.grade)}>
                {Array.from({ length: 13 }, (_, g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}
              </select>
            </label>
          </div>
          <label>School (optional)<input name="school" maxLength={80} /></label>
          {formError && <p className="error">{formError}</p>}
          <button className="primary">Add year</button>
          <button type="button" className="link" onClick={() => setAdding(false)}>Cancel</button>
        </form>
      )}
    </>
  );
}
