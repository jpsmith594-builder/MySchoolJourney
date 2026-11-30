import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Header } from '../components/Header';
import { LineChart } from '../components/LineChart';
import { Segmented } from '../components/Segmented';
import { gradeLabel, inScope, markPts, pct, ptsText, shortName, termPattern } from '../lib/insights';
import { useStore } from '../lib/store';

export default function Subject() {
  const { subjectId = '' } = useParams();
  const { learner, years, marks } = useStore();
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
          <span className="legend"><span className="swatch line" />Mark</span></div>
        <LineChart ariaLabel={`Line chart of ${name} marks by term`}
                   points={rows.map((r) => ({ year: r.calendar_year, grade: r.grade, term: r.term, value: Number(r.mark_percent) }))} />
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
        <div className="kicker teal">Pattern spotted</div>
        <p className="body">{pattern}</p>
      </section>
    </>
  );
}
