import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Header } from '../components/Header';
import { LineChart } from '../components/LineChart';
import { Segmented } from '../components/Segmented';
import { setGoal } from '../lib/api';
import { currentGoal, gradeLabel, inScope, markPts, pct, ptsText, seasonBars, shortName, termPattern } from '../lib/insights';
import { useStore } from '../lib/store';

export default function Subject() {
  const { subjectId = '' } = useParams();
  const { learner, years, marks, activities, goals, reload } = useStore();
  const [goalError, setGoalError] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [view, setView] = useState('all');
  const id = Number(subjectId);
  if (!learner) return <Header title="Subject" back="/story" />;

  const mine = marks.filter((m) => m.subject_id === id);
  const name = mine[0]?.subject_name ?? 'Subject';
  const subjects = [...new Map(marks.map((m) => [m.subject_id, m.subject_name])).entries()];
  const year = view === 'all' ? null : Number(view);
  const rows = inScope(mine, year);
  const sortedYears = [...years].sort((a, b) => a.calendar_year - b.calendar_year);
  const options = [{ id: 'all', label: 'All years' }, ...sortedYears.map((y) => ({ id: String(y.calendar_year), label: gradeLabel(y.grade) }))];

  const values = rows.map((r) => Number(r.mark_percent));
  const first = rows[0], last = rows[rows.length - 1];
  const best = rows.reduce<typeof first | undefined>((b, r) => (!b || Number(r.mark_percent) > Number(b.mark_percent) ? r : b), undefined);
  const change = values.length > 1 ? values[values.length - 1] - values[0] : null;
  const latestChange = last?.change_since_previous_term ?? null;
  const pattern = termPattern(markPts(rows));
  const goal = currentGoal(goals, id);
  const linePoints = rows.map((r) => ({ year: r.calendar_year, grade: r.grade, term: r.term, value: Number(r.mark_percent) }));
  const bars = seasonBars(linePoints, activities, years);
  async function saveGoal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = Number(new FormData(e.currentTarget).get('target'));
    if (!(target >= 1 && target <= 100)) { setGoalError('Enter a goal between 1 and 100.'); return; }
    try { await setGoal(learner!.id, id, target); setEditingGoal(false); setGoalError(''); await reload(); }
    catch (err) { setGoalError((err as Error).message); }
  }
  const subtitle = last ? `${gradeLabel(last.grade)} · Term ${last.term} · latest ${pct(last.mark_percent)}` : 'No marks yet';

  return (
    <>
      <Header title={shortName(name)} back="/story" />
      <p className="muted subline">{subtitle}</p>

      <div className="chips" role="list">
        {subjects.map(([sid, sname]) => (
          <Link key={sid} role="listitem" to={`/subject/${sid}`} className={`schip ${sid === id ? 'on' : ''}`}>{shortName(sname)}</Link>
        ))}
      </div>
      {options.length > 1 && <Segmented label={`Show ${shortName(name)} results for`} options={options} value={view} onChange={setView} />}

      <section className="card">
        <div className="between"><h3>Marks by term</h3>
          <span className="legend"><span className="swatch line" />Mark{goal && <><span className="swatch goal" />My goal</>}</span></div>
        <LineChart ariaLabel={`Line chart of ${name} marks by term`} points={linePoints} goal={goal ? Number(goal.target_percent) : null} bars={bars} />
      </section>

      {rows.length > 0 && (
        <div className="tiles">
          <div className="tile teal"><small>Latest mark</small><b>{pct(last.mark_percent)}
            {latestChange !== null && <em> {ptsText(latestChange)} since last term</em>}</b></div>
          <div className="tile amber"><small>Best so far</small><b>{pct(best?.mark_percent)}
            {best && <em> Gr {best.grade} · T{best.term}</em>}</b></div>
          {change !== null && (
            <div className={`tile ${change >= 0 ? 'teal' : 'coral'} wide`}>
              <small>Since {gradeLabel(first.grade)}, Term {first.term}</small><b>{ptsText(change)}</b></div>
          )}
        </div>
      )}

      <section className="card">
        <div className="between"><h3>My goal for {shortName(name)}</h3>
          {!editingGoal && <button className="link" onClick={() => setEditingGoal(true)}>{goal ? 'Change' : 'Set a goal'}</button>}</div>
        {!editingGoal && <p className="body">{goal ? `${Math.round(Number(goal.target_percent))}%${last ? (Number(last.mark_percent) >= Number(goal.target_percent) ? '. Reached, well done.' : `. ${Math.round(Number(goal.target_percent) - Number(last.mark_percent))} points to go.`) : ''}` : 'A goal shows as a dashed line on the chart.'}</p>}
        {editingGoal && (
          <form className="inline" onSubmit={saveGoal}>
            <input name="target" inputMode="decimal" placeholder="e.g. 70" defaultValue={goal ? Math.round(Number(goal.target_percent)) : ''} aria-label="Goal percentage" />
            <button className="primary">Save</button>
            <button type="button" className="link" onClick={() => setEditingGoal(false)}>Cancel</button>
          </form>
        )}
        {goalError && <p className="error small">{goalError}</p>}
      </section>

      <section className="card">
        <div className="kicker teal">Pattern spotted</div>
        <p className="body">{pattern}</p>
      </section>
    </>
  );
}
