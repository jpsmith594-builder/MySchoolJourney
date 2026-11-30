import { gradeLabel } from '../lib/insights';

export type LinePoint = { year: number; grade: number; term: number; value: number };

// Marks by term, as in the subject story design: teal line, latest mark in coral.
export function LineChart({ points, ariaLabel }: { points: LinePoint[]; ariaLabel: string }) {
  if (points.length === 0) return <p className="muted">No marks yet.</p>;
  const W = 350, H = 200, L = 34, R = 14, T = 16, B = 40;
  const vals = points.map((p) => p.value);
  const lo = Math.max(0, Math.floor((Math.min(...vals) - 8) / 10) * 10);
  const hi = Math.min(100, Math.ceil((Math.max(...vals) + 8) / 10) * 10);
  const step = hi - lo > 40 ? 20 : 10;
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  const x = (i: number) => (points.length === 1 ? (L + W - R) / 2 : L + 6 + ((W - R - L - 12) * i) / (points.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo || 1));
  const multiYear = new Set(points.map((p) => p.year)).size > 1;
  const groups: { label: string; from: number; to: number }[] = [];
  points.forEach((p, i) => {
    const label = multiYear ? gradeLabel(p.grade) : `Term ${p.term}`;
    const g = groups[groups.length - 1];
    if (multiYear && g && g.label === label) g.to = i; else groups.push({ label, from: i, to: i });
  });
  const last = points.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="chart">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" />
          <text x={L - 6} y={y(t) + 4} textAnchor="end" className="axis">{t}</text>
        </g>
      ))}
      {points.length > 1 && (
        <polyline fill="none" className="line" points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} />
      )}
      {points.map((p, i) => i !== last && <circle key={i} cx={x(i)} cy={y(p.value)} r={4} className="pt" />)}
      <circle cx={x(last)} cy={y(points[last].value)} r={6.5} className="pt-last" />
      <text x={x(last)} y={y(points[last].value) - 12} textAnchor={points.length === 1 ? 'middle' : 'end'} className="lbl-last">
        {Math.round(points[last].value)}%
      </text>
      {points.length > 1 && (
        <text x={x(0)} y={y(points[0].value) + 20} className="lbl-first">{Math.round(points[0].value)}%</text>
      )}
      {groups.map((g) => (
        <text key={g.label + g.from} x={(x(g.from) + x(g.to)) / 2} y={H - 14} textAnchor="middle" className="axis">{g.label}</text>
      ))}
    </svg>
  );
}
