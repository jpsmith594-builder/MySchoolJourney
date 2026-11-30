import type { TermAverage } from '../lib/types';

// Bars: average with every subject (Life Orientation included). Dots: average without Life Orientation.
export function StoryChart({ rows }: { rows: TermAverage[] }) {
  const data = rows.filter((r) => r.average_percent !== null);
  if (data.length === 0) return <p className="muted">No marks yet. Add a term to see the story.</p>;

  const W = 340, H = 220, left = 30, bottom = 40, top = 12, right = 8;
  const plotW = W - left - right, plotH = H - top - bottom;
  const slot = plotW / data.length;
  const barW = Math.min(34, slot * 0.6);
  const y = (v: number) => top + plotH * (1 - v / 100);
  const label = (r: TermAverage) => `T${r.term}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" className="chart"
         aria-label="Term averages. Bars include Life Orientation, dots leave it out.">
      {[0, 25, 50, 75, 100].map((g) => (
        <g key={g}>
          <line x1={left} x2={W - right} y1={y(g)} y2={y(g)} className="grid" />
          <text x={left - 4} y={y(g) + 3} textAnchor="end" className="axis">{g}</text>
        </g>
      ))}
      {data.map((r, i) => {
        const cx = left + slot * i + slot / 2;
        const showYear = i === 0 || data[i - 1].calendar_year !== r.calendar_year;
        return (
          <g key={`${r.calendar_year}-${r.term}`}>
            <rect x={cx - barW / 2} y={y(r.average_percent!)} width={barW}
                  height={y(0) - y(r.average_percent!)} rx={3} className="bar" />
            <text x={cx} y={y(r.average_percent!) - 4} textAnchor="middle" className="val">
              {Math.round(r.average_percent!)}
            </text>
            {r.average_excluding_lo !== null && (
              <circle cx={cx} cy={y(r.average_excluding_lo)} r={4} className="dot" />
            )}
            <text x={cx} y={H - bottom + 14} textAnchor="middle" className="axis">{label(r)}</text>
            {showYear && (
              <text x={cx - barW / 2} y={H - 6} className="axis strong">{r.calendar_year} · Gr {r.grade}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
