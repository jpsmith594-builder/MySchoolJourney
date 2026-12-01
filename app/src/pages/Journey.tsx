import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AddLearner } from '../components/AddLearner';
import { Header } from '../components/Header';
import { addEnrolment } from '../lib/api';
import { GRADES, gradeLabel, latestPeriod, pct, ptsText, shortName, termBars } from '../lib/insights';
import { useStore } from '../lib/store';
import type { Enrolment } from '../lib/types';

const aheadNote = (g: number) => (g === 12 ? 'Matric year, still ahead' : g === 11 ? 'Subject choices matter most here' : 'Still ahead');
const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
type Draft = { year: number; grade: number };
type Item = { kind: 'year'; g: number; y: Enrolment } | { kind: 'empty'; g: number };

export default function Journey() {
  const { learner, years, avgs, marks, loading, error, reload } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState('');

  if (!learner) return (<><Header title="Welcome" /><AddLearner first /></>);
  if (error) return (<><Header title={`${learner.first_name}'s journey`} /><p className="error">{error}</p></>);

  const newestFirst = [...years].sort((a, b) => b.calendar_year - a.calendar_year);
  const now = newestFirst[0];
  // The year a grade falls in, worked out from the latest year the family has added.
  const yearFor = (g: number) => (now ? now.calendar_year + (g - now.grade) : new Date().getFullYear());

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await addEnrolment(learner!.id, Number(f.get('year')), Number(f.get('grade')), String(f.get('school') ?? '').trim());
      setDraft(null); setFormError(''); await reload();
    } catch (err) { setFormError((err as Error).message); }
  }

  const yearInfo = (calendarYear: number) => {
    const a = avgs.filter((x) => x.calendar_year === calendarYear && x.average_percent !== null);
    const { bars } = termBars(marks, calendarYear);
    return { a, bars, average: mean(a.map((x) => Number(x.average_percent))) };
  };

  // Always Grades 12 down to 8: a recorded year where there is one, a placeholder where not.
  const items: Item[] = GRADES.flatMap((g): Item[] => {
    const recorded = newestFirst.filter((y) => y.grade === g);
    return recorded.length ? recorded.map((y): Item => ({ kind: 'year', g, y })) : [{ kind: 'empty', g }];
  });

  return (
    <>
      <Header title={`${learner.first_name}'s journey`}
        pill={now && <span className="pill teal">{gradeLabel(now.grade)} · {now.calendar_year}</span>} />
      {loading && <p className="muted">Loading…</p>}
      {!now && !loading && <p className="muted">Tap the grade {learner.first_name} is in now to start. Earlier grades can be added too.</p>}

      <div className="timeline">
        {items.map((item) => {
          if (item.kind === 'empty') {
            const g = item.g;
            const ahead = !!now && g > now.grade;
            return (
              <div className="tl" key={`g${g}`}>
                <div className="rail"><span className={`dot ${ahead ? 'future' : 'start'}`} /></div>
                {ahead ? (
                  <div className="tcard future"><b>{gradeLabel(g)} · {yearFor(g)}</b><span>{aheadNote(g)}</span></div>
                ) : (
                  <button className="tcard earlier" onClick={() => setDraft({ year: yearFor(g), grade: g })}>
                    <b>{gradeLabel(g)}{now ? ` · ${yearFor(g)}` : ''}</b>
                    <span>{now ? 'Add this year to complete the story' : 'Tap to add this year and enter the term marks'}</span>
                  </button>
                )}
              </div>
            );
          }
          const y = item.y;
          const info = yearInfo(y.calendar_year);
          const isNow = y.id === now.id;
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
                <Link to="/add" className="tcard past">
                  <div className="between"><b>{gradeLabel(y.grade)} · {y.calendar_year}</b>
                    <span className="muted small">{info.average === null ? 'No marks yet' : `Year average ${pct(info.average)}`}</span></div>
                  {top && <div className="pills"><span className="pill teal">Strongest: {shortName(top.name)} {pct(top.value)}</span></div>}
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {!draft && now && (
        <button className="link" onClick={() => setDraft({ year: now.calendar_year, grade: now.grade })}>Repeated a year? Add it here</button>
      )}

      {draft && (
        <form className="card" onSubmit={add} key={`${draft.grade}-${draft.year}`}>
          <h2>Add {gradeLabel(draft.grade)}</h2>
          <div className="two">
            <label>Year<input name="year" type="number" min={2000} max={2100} defaultValue={draft.year} required /></label>
            <label>Grade
              <select name="grade" defaultValue={String(draft.grade)}>
                {GRADES.slice().reverse().map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}
              </select>
            </label>
          </div>
          <label>School (optional)<input name="school" maxLength={80} /></label>
          {formError && <p className="error">{formError}</p>}
          <button className="primary">Add year</button>
          <button type="button" className="link" onClick={() => setDraft(null)}>Cancel</button>
        </form>
      )}
    </>
  );
}
