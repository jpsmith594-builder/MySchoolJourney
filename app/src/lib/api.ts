import { neon } from './neon';
import type { Enrolment, Learner, Mark, MarkRow, Subject, TermAverage } from './types';

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// Profiles are created by the app on first sign-in, as the signed-in user.
export async function ensureProfile(userId: string, name: string) {
  const found = check(await neon.from('profiles').select('id').eq('id', userId));
  if ((found as unknown[]).length === 0) {
    check(await neon.from('profiles').insert({ id: userId, display_name: name || 'Parent', role: 'parent' }));
  }
}

export async function listLearners(): Promise<Learner[]> {
  return check(await neon.from('learners').select('id, first_name').order('first_name')) as Learner[];
}

export async function getLearner(id: string): Promise<Learner> {
  return check(await neon.from('learners').select('id, first_name').eq('id', id).single()) as Learner;
}

export async function addLearner(firstName: string, userId: string) {
  check(await neon.from('learners').insert({ first_name: firstName, created_by: userId }));
}

export async function listEnrolments(learnerId: string): Promise<Enrolment[]> {
  return check(
    await neon
      .from('enrolments')
      .select('id, calendar_year, grade, school_name')
      .eq('learner_id', learnerId)
      .order('calendar_year'),
  ) as Enrolment[];
}

export async function addEnrolment(learnerId: string, year: number, grade: number, school: string) {
  check(
    await neon
      .from('enrolments')
      .insert({ learner_id: learnerId, calendar_year: year, grade, school_name: school || null }),
  );
}

export async function termAverages(learnerId: string): Promise<TermAverage[]> {
  return check(
    await neon
      .from('term_averages')
      .select('learner_id, calendar_year, grade, term, average_percent, average_excluding_lo, subjects_counted')
      .eq('learner_id', learnerId)
      .order('calendar_year')
      .order('term'),
  ) as TermAverage[];
}

export async function subjectsForGrade(grade: number): Promise<Subject[]> {
  return check(
    await neon
      .from('subjects')
      .select('id, name, short_name, category, created_for_learner')
      .lte('min_grade', grade)
      .gte('max_grade', grade)
      .order('category')
      .order('name'),
  ) as Subject[];
}

export async function addExtraSubject(learnerId: string, name: string): Promise<Subject> {
  return check(
    await neon
      .from('subjects')
      .insert({ name, short_name: name.slice(0, 20), category: 'other', created_for_learner: learnerId })
      .select('id, name, short_name, category, created_for_learner')
      .single(),
  ) as Subject;
}

// Marks already saved for this term, or, if the term is empty, the subjects of the previous
// term with blank marks, so a family only picks their subjects once.
export async function loadTerm(enrolmentId: string, term: number, allSubjects: Subject[]): Promise<MarkRow[]> {
  const byId = new Map(allSubjects.map((s) => [s.id, s]));
  const rowsFor = async (t: number, keepValues: boolean): Promise<MarkRow[]> => {
    const tr = check(
      await neon.from('term_results').select('id').eq('enrolment_id', enrolmentId).eq('term', t),
    ) as { id: string }[];
    if (tr.length === 0) return [];
    const marks = check(
      await neon.from('subject_marks').select('subject_id, mark_percent').eq('term_result_id', tr[0].id),
    ) as { subject_id: number; mark_percent: number | null }[];
    return marks
      .filter((m) => byId.has(m.subject_id))
      .map((m) => ({
        subject: byId.get(m.subject_id)!,
        value: keepValues && m.mark_percent !== null ? String(m.mark_percent) : '',
      }));
  };
  const current = await rowsFor(term, true);
  if (current.length > 0 || term === 1) return current;
  return rowsFor(term - 1, false);
}

export async function saveTerm(learnerId: string, enrolmentId: string, term: number, rows: MarkRow[]) {
  const filled = rows.filter((r) => r.value.trim() !== '');
  const tr = check(
    await neon
      .from('term_results')
      .upsert({ learner_id: learnerId, enrolment_id: enrolmentId, term }, { onConflict: 'enrolment_id,term' })
      .select('id')
      .single(),
  ) as { id: string };
  if (filled.length === 0) return;
  check(
    await neon.from('subject_marks').upsert(
      filled.map((r) => ({
        learner_id: learnerId,
        term_result_id: tr.id,
        subject_id: r.subject.id,
        mark_percent: Number(r.value),
      })),
      { onConflict: 'term_result_id,subject_id' },
    ),
  );
}

// Every recorded mark for a learner, with its year, grade and term. A learner has a few hundred
// at most, so the screens fetch once and work out the story in the browser.
export async function allMarks(learnerId: string): Promise<Mark[]> {
  return check(
    await neon
      .from('subject_term_marks')
      .select('calendar_year, grade, term, subject_id, subject_name, mark_percent, change_since_previous_term')
      .eq('learner_id', learnerId)
      .order('calendar_year')
      .order('term'),
  ) as Mark[];
}
