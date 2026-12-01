import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../components/Header';
import { Segmented } from '../components/Segmented';
import { barTone, gradeLabel, inScope, mostImproved, pct, pts, shortName, ptsText, storyText, termBars, termPattern } from '../lib/insights';
import { useStore } from '../lib/store';

export default function Story() {
  const { learner, years, avgs, marks, loading } = useStore();
  const [view, setView] = useState('all');
  if (!learner) return <><Header title="My story" /><p className="muted">Add a learner first.</p></>;

  const year = view === 'all' ? null : Number(view);
  const sortedYears = [...years].sort((a, b) => a.calendar_year - b.calendar_year);
  const options = [{ id: 'all', label: 'All years' }, ...sortedYears.map((y) => ({ id: String(y.calendar_year), label: gradeLabel(y.grade) }))];
  const story = storyText(avgs, marks, year);
  const { period, bars } = termBars(marks, year);
  const improved = mostImproved(marks, year);
  const scopedAvgs = inScope(avgs, year);
  const pattern = termPattern(pts(scopedAvgs));
  const yearAvgs = sortedYears.map((y) => {
    const a = avgs.filter((x) => x.calendar_year === y.calendar_year && x.average_percent !== null).map((x) => Number(x.average_percent));
    return { y, avg: a.length ? a.reduce((p, q) => p + q, 0) / a.length : null };
  }).filter((x) => x.avg !== null);
  const termRows = [1, 2, 3, 4].map((t) => scopedAvgs.find((a) => a.term === t));
  const lastIdx = termRows.reduce((acc, v, i) => (v ? i : acc), -1);
  const first = pts(scopedAvgs)[0];
  const lastPt = pts(scopedAvgs).slice(-1)[0];
  const delta = first && lastPt && (first !== lastPt) ? Math.round(lastPt.value - first.value) : null;
  const strongest = bars[0];

  return (
    <>
      <Header title="My story" />
      {options.length > 1 && <Segmented label="Show results for" options={options} value={view} onChange={setView} />}
      {loading && <p className="muted">Loading…</p>}

      <section className="dark">
        <div className="kicker">{story.title}</div>
        <p>{story.text}</p>
        {year === null && yearAvgs.length > 0 && (
          <div className="flow">
            {yearAvgs.map(({ y, avg }, i) => (
              <span key={y.id} className="flow-item">
                {i > 0 && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F4B63D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}
                <span className={`fpill ${i === yearAvgs.length - 1 ? 'last' : ''}`}>Gr {y.grade} · {Math.round(avg!)}%</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {year !== null && (
        <section className="card">
          <div className="between"><h3>Average by term</h3>
            {delta !== null && <span className={`pill ${delta >= 0 ? 'teal' : 'coral'}`}>{ptsText(delta)} so far</span>}</div>
          <div className="tbars">
            {termRows.map((r, i) => (
              <div key={i} className="tcol">
                <span className={`tval ${i === lastIdx ? 'now' : ''}`}>{r ? pct(r.average_percent) : 'Ahead'}</span>
                <span className={`tbar ${r ? (i === lastIdx ? 'now' : '') : 'ahead'}`}
                      style={{ height: r ? Math.max(10, (Number(r.average_percent) - 50) * 3.2) : 70 }} />
              </div>
            ))}
          </div>
          <div className="tlabels"><span>Term 1</span><span>Term 2</span><span>Term 3</span><span>Term 4</span></div>
        </section>
      )}

      {bars.length > 0 && (
        <section className="card tight">
          <div className="between"><h3>Where you shine and where to focus</h3><span className="muted small nowrap">Term {period?.term}</span></div>
          {bars.map((b) => (
            <Link key={b.id} to={`/subject/${b.id}`} className="barrow">
              <span>{shortName(b.name)}</span>
              <span className="track"><span className={`fill ${barTone(b.value)}`} style={{ width: `${b.value}%` }} /></span>
              <b className={barTone(b.value) === 'low' ? 'lowtxt' : ''}>{pct(b.value)}</b>
            </Link>
          ))}
          <p className="muted small">Tap a subject to see its story.</p>
        </section>
      )}

      {year !== null && bars.length > 0 && (
        <div className="tiles">
          <div className="tile teal"><small>Strongest subject</small><b>{shortName(strongest.name)} {pct(strongest.value)}</b></div>
          <div className="tile amber"><small>Most improved</small><b>{improved ? `${shortName(improved.name)} ${ptsText(improved.delta)}` : 'Not enough terms yet'}</b></div>
        </div>
      )}

      <section className="card">
        <div className="kicker teal">Pattern spotted</div>
        <p className="body">{pattern}</p>
      </section>

      <Link to="/careers" className="cta">
        <div><b>Careers that fit your strengths</b><span>See ideas to explore</span></div>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </Link>
    </>
  );
}
