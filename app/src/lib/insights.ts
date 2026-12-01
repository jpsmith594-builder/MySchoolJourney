import type { Mark, TermAverage } from './types';

export const gradeLabel = (g: number) => (g === 0 ? 'Grade R' : `Grade ${g}`);
// This is a high school app: Grades 8 to 12 only, newest first.
export const GRADES = [12, 11, 10, 9, 8];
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
  let best: { name: string; delta: number; fromGrade: number } | null = null;
  for (const list of bySubject.values()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => pos(a.calendar_year, a.term) - pos(b.calendar_year, b.term));
    const delta = Number(sorted[sorted.length - 1].mark_percent) - Number(sorted[0].mark_percent);
    if (delta > 0 && (!best || delta > best.delta)) best = { name: sorted[0].subject_name, delta, fromGrade: sorted[0].grade };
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

// ---- Extramural bars under the chart -------------------------------------------------------
import type { Activity, CareerField, Enrolment, Goal } from './types';

export type SeasonBar = { label: string; from: number; to: number; row: number };

// Which chart points (year and term) does each season cover? Lay overlapping ones on separate rows.
export function seasonBars(points: { year: number; term: number }[], activities: Activity[], years: Enrolment[]): SeasonBar[] {
  const yearOf = new Map(years.map((y) => [y.id, y.calendar_year]));
  const found: { label: string; from: number; to: number }[] = [];
  for (const a of activities) {
    for (const s of a.activity_seasons) {
      const y = yearOf.get(s.enrolment_id);
      const idx = points.map((p, i) => (p.year === y && p.term >= s.first_term && p.term <= s.last_term ? i : -1)).filter((i) => i >= 0);
      if (idx.length) found.push({ label: a.name, from: Math.min(...idx), to: Math.max(...idx) });
    }
  }
  found.sort((p, q) => p.from - q.from);
  const rowEnds: number[] = [];
  return found.map((f) => {
    let row = rowEnds.findIndex((end) => end < f.from);
    if (row === -1) { row = rowEnds.length; rowEnds.push(f.to); } else rowEnds[row] = f.to;
    return { ...f, row };
  });
}

export const currentGoal = (goals: Goal[], subjectId: number | null) =>
  goals.find((g) => g.subject_id === subjectId) ?? null;   // goals arrive newest first

// ---- Career pointers -------------------------------------------------------------------------
export type Chip = { name: string; value: number | null; tone: 'good' | 'ok' | 'low' | 'missing' };
export type Fit = { field: CareerField; level: 'strong' | 'lift' | 'later' | 'none'; chips: Chip[] };

export function latestBySubject(marks: Mark[]) {
  const latest = new Map<number, { value: number; at: number }>();
  for (const m of marks) {
    const at = pos(m.calendar_year, m.term);
    const cur = latest.get(m.subject_id);
    if (!cur || at > cur.at) latest.set(m.subject_id, { value: Number(m.mark_percent), at });
  }
  return new Map([...latest].map(([k, v]) => [k, v.value]));
}

const order = { strong: 0, lift: 1, later: 2, none: 3 } as const;

// Ideas to explore, never decisions: compare the latest mark in each subject a field usually asks for.
export function careerFits(fields: CareerField[], marks: Mark[]): Fit[] {
  const latest = latestBySubject(marks);
  return fields.map((field) => {
    const core = field.career_field_subjects.filter((c) => c.weight === 'core');
    const chips: Chip[] = field.career_field_subjects.map((c) => {
      const v = latest.get(c.subjects.id);
      return { name: shortName(c.subjects.name), value: v ?? null, tone: (v === undefined ? 'missing' : barTone(v)) as Chip['tone'] };
    }).filter((c) => c.tone !== 'missing' || core.some((k) => shortName(k.subjects.name) === c.name));
    const have = core.filter((c) => latest.has(c.subjects.id)).map((c) => latest.get(c.subjects.id)!);
    let level: Fit['level'] = 'none';
    if (have.length > 0) {
      const avg = have.reduce((a, b) => a + b, 0) / have.length;
      if (avg >= 70 && Math.min(...have) >= 65 && have.length === core.length) level = 'strong';
      else if (avg >= 55) level = 'lift';
      else level = 'later';
    }
    return { field, level, chips };
  }).sort((a, b) => order[a.level] - order[b.level] || a.field.name.localeCompare(b.field.name));
}

export const fitLabel = { strong: 'Strong fit', lift: 'Possible, with a lift', later: 'A longer road', none: 'No marks yet' } as const;
