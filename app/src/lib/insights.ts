import type { Mark, TermAverage } from './types';

export const gradeLabel = (g: number) => (g === 0 ? 'Grade R' : `Grade ${g}`);
const pos = (year: number, term: number) => year * 10 + term;

export function shortName(name: string): string {
  return name
    .replace(' Home Language', ' HL')
    .replace(' First Additional Language', ' FAL')
    .replace(' Second Additional Language', ' SAL')
    .replace('Physical Sciences', 'Phys Sci')
    .replace('Mathematical Literacy', 'Maths Lit')
    .replace('Mathematics', 'Maths');
}

export const inScope = <T extends { calendar_year: number }>(rows: T[], year: number | null) =>
  year === null ? rows : rows.filter((r) => r.calendar_year === year);

export function latestPeriod(rows: { calendar_year: number; term: number; grade: number }[]) {
  let best: { calendar_year: number; term: number; grade: number } | null = null;
  for (const r of rows) if (!best || pos(r.calendar_year, r.term) > pos(best.calendar_year, best.term)) best = r;
  return best;
}

export type Bar = { id: number; name: string; value: number };

// Subjects of the most recent term in scope, highest first.
export function termBars(marks: Mark[], year: number | null) {
  const rows = inScope(marks, year);
  const last = latestPeriod(rows);
  if (!last) return { period: null, bars: [] as Bar[] };
  const bars = rows
    .filter((m) => m.calendar_year === last.calendar_year && m.term === last.term)
    .map((m) => ({ id: m.subject_id, name: m.subject_name, value: Number(m.mark_percent) }))
    .sort((a, b) => b.value - a.value);
  return { period: last, bars };
}

export const barTone = (v: number) => (v >= 75 ? 'good' : v >= 65 ? 'ok' : 'low');

// The subject that rose most between its first and latest mark in scope.
export function mostImproved(marks: Mark[], year: number | null) {
  const bySubject = new Map<number, Mark[]>();
  for (const m of inScope(marks, year)) bySubject.set(m.subject_id, [...(bySubject.get(m.subject_id) ?? []), m]);
  let best: { name: string; delta: number } | null = null;
  for (const list of bySubject.values()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => pos(a.calendar_year, a.term) - pos(b.calendar_year, b.term));
    const delta = Number(sorted[sorted.length - 1].mark_percent) - Number(sorted[0].mark_percent);
    if (delta > 0 && (!best || delta > best.delta)) best = { name: sorted[0].subject_name, delta };
  }
  return best;
}

type Pt = { calendar_year: number; grade: number; term: number; value: number };

// "Term 3 dipped in Grade 8 and Grade 9": the same term going down (or up) in more than one year.
export function termPattern(points: Pt[]): string {
  const byYear = new Map<number, Pt[]>();
  for (const p of points) byYear.set(p.calendar_year, [...(byYear.get(p.calendar_year) ?? []), p]);
  const moves = new Map<number, { grade: number; diff: number }[]>();
  for (const list of byYear.values()) {
    const sorted = [...list].sort((a, b) => a.term - b.term);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].term !== sorted[i - 1].term + 1) continue;
      const t = sorted[i].term;
      moves.set(t, [...(moves.get(t) ?? []), { grade: sorted[i].grade, diff: sorted[i].value - sorted[i - 1].value }]);
    }
  }
  const joinGrades = (g: number[]) => g.map(gradeLabel).join(' and ');
  for (const [t, list] of [...moves].sort((a, b) => a[0] - b[0])) {
    const dips = list.filter((m) => m.diff < 0);
    if (dips.length >= 2) {
      const held = list.filter((m) => m.diff >= 0);
      return `Term ${t} dipped in ${joinGrades(dips.map((m) => m.grade))}`
        + (held.length ? `, but held up in ${joinGrades(held.map((m) => m.grade))}.` : '. Worth planning for.');
    }
  }
  for (const [t, list] of [...moves].sort((a, b) => a[0] - b[0])) {
    if (list.length >= 2 && list.every((m) => m.diff > 0))
      return `Term ${t} rose in ${joinGrades(list.map((m) => m.grade))}. Whatever you do in that term is working.`;
  }
  const all = [...moves.values()].flat();
  if (all.length === 0) return 'Patterns show up once there are a few terms to compare.';
  return 'No repeating dip or rise yet. Patterns need a few more terms.';
}

export const pts = (avgs: TermAverage[]): Pt[] =>
  avgs.filter((a) => a.average_percent !== null)
      .map((a) => ({ calendar_year: a.calendar_year, grade: a.grade, term: a.term, value: Number(a.average_percent) }));

export const markPts = (marks: Mark[]): Pt[] =>
  marks.map((m) => ({ calendar_year: m.calendar_year, grade: m.grade, term: m.term, value: Number(m.mark_percent) }));

export const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(Math.round(n))}`;
export const ptsText = (n: number) => `${signed(n)} ${Math.abs(Math.round(n)) === 1 ? 'pt' : 'pts'}`;
export const pct = (n: number | null | undefined) => (n === null || n === undefined ? '–' : `${Math.round(Number(n))}%`);

const listNames = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

// The dark "story so far" card.
export function storyText(avgs: TermAverage[], marks: Mark[], year: number | null): { title: string; text: string } {
  const a = pts(inScope(avgs, year)).sort((x, y) => pos(x.calendar_year, x.term) - pos(y.calendar_year, y.term));
  if (a.length === 0) return { title: 'Your story so far', text: 'Add some term marks and your story starts here.' };
  const first = a[0], last = a[a.length - 1];
  const { bars } = termBars(marks, year);
  const top = bars.slice(0, 2).map((b) => shortName(b.name));
  const low = bars.length >= 3 ? shortName(bars[bars.length - 1].name) : null;
  const strength = top.length ? ` ${listNames(top)} ${top.length > 1 ? 'are' : 'is'} carrying you${low ? `, and ${low} has the most room to grow` : ''}.` : '';
  if (year === null) {
    const firstYear = a.filter((p) => p.calendar_year === first.calendar_year);
    const startAvg = firstYear.reduce((t, p) => t + p.value, 0) / firstYear.length;
    const head = first.calendar_year === last.calendar_year
      ? `You are at ${Math.round(last.value)}% in ${gradeLabel(last.grade)}, Term ${last.term}.`
      : `You started ${gradeLabel(first.grade)} with a ${Math.round(startAvg)}% average and you are now at ${Math.round(last.value)}%.`;
    return { title: 'Your story so far', text: head + strength };
  }
  const head = a.length === 1
    ? `${gradeLabel(last.grade)} is under way: ${Math.round(last.value)}% in Term ${last.term}.`
    : `${gradeLabel(last.grade)} started at ${Math.round(first.value)}% in Term ${first.term} and is at ${Math.round(last.value)}% in Term ${last.term}.`;
  return { title: `${gradeLabel(last.grade)} · ${last.calendar_year}`, text: head + strength };
}
