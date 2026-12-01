import { neon } from './neon';
import { pendingSignup } from './join';
import type { Role, Activity, CareerField, Enrolment, Goal, Learner, Mark, MarkRow, Subject, TermAverage } from './types';

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// Profiles are created by the app on first sign-in, as the signed-in user.
export async function ensureProfile(userId: string, name: string): Promise<Role> {
  const found = check(await neon.from('profiles').select('id, role').eq('id', userId)) as { role: Role }[];
  if (found.length > 0) return found[0].role;
  // First sign-in: the role chosen on the sign-up form (a learner arrives with an invite code).
  const role: Role = pendingSignup()?.role === 'learner' ? 'learner' : 'parent';
  check(await neon.from('profiles').insert({ id: userId, display_name: name || (role === 'learner' ? 'Learner' : 'Parent'), role }));
  return role;
}

// Learner logins. The database does the checking; these only call it.
export async function createInvite(learnerId: string): Promise<string> {
  return check(await neon.rpc('create_learner_invite', { p_learner: learnerId })) as string;
}
export async function claimInvite(code: string): Promise<void> {
  check(await neon.rpc('claim_learner_invite', { p_code: code }));
}
export async function unlinkLogin(learnerId: string): Promise<void> {
  check(await neon.rpc('unlink_learner_login', { p_learner: learnerId }));
}
export async function renameLearner(id: string, firstName: string) {
  const name = firstName.trim();
  if (!name) throw new Error('Enter a first name.');
  check(await neon.from('learners').update({ first_name: name }).eq('id', id));
}
export async function deleteLearner(id: string) {
  check(await neon.from('learners').delete().eq('id', id));
}
export async function setShareExtramurals(learnerId: string, share: boolean): Promise<void> {
  check(await neon.from('learners').update({ share_extramurals: share }).eq('id', learnerId));
}

export async function listLearners(): Promise<Learner[]> {
  return check(await neon.from('learners').select('id, first_name, share_extramurals, user_id').order('first_name')) as Learner[];
}

export async function getLearner(id: string): Promise<Learner> {
  return check(await neon.from('learners').select('id, first_name, share_extramurals, user_id').eq('id', id).single()) as Learner;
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
  if (!Number.isInteger(grade) || grade < 8 || grade > 12) throw new Error('Choose a grade from 8 to 12.');
  check(
    await neon
      .from('enrolments')
      .insert({ learner_id: learnerId, calendar_year: year, grade, school_name: school || null }),
  );
}

export async function updateEnrolment(id: string, year: number, grade: number, school: string) {
  if (!Number.isInteger(grade) || grade < 8 || grade > 12) throw new Error('Choose a grade from 8 to 12.');
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new Error('Enter a valid year.');
  const res = await neon.from('enrolments').update({ calendar_year: year, grade, school_name: school || null }).eq('id', id);
  if (res.error) {
    throw new Error(/duplicate|unique/i.test(res.error.message) ? `There is already a school year for ${year}.` : res.error.message);
  }
}

export async function deleteEnrolment(id: string) {
  check(await neon.from('enrolments').delete().eq('id', id));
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

export async function listActivities(learnerId: string): Promise<Activity[]> {
  return check(
    await neon
      .from('activities')
      .select('id, name, category, activity_seasons(id, enrolment_id, first_term, last_term, role_or_achievement)')
      .eq('learner_id', learnerId)
      .order('name'),
  ) as Activity[];
}

export async function addSeason(
  learnerId: string, existing: Activity[], name: string, category: string,
  enrolmentId: string, firstTerm: number, lastTerm: number, role: string,
) {
  let activity = existing.find((a) => a.name.toLowerCase() === name.toLowerCase());
  if (!activity) {
    activity = check(
      await neon.from('activities').insert({ learner_id: learnerId, name, category }).select('id, name, category').single(),
    ) as Activity;
  }
  check(
    await neon.from('activity_seasons').insert({
      learner_id: learnerId, activity_id: activity.id, enrolment_id: enrolmentId,
      first_term: firstTerm, last_term: lastTerm, role_or_achievement: role || null,
    }),
  );
}

export async function deleteSeason(id: string) {
  check(await neon.from('activity_seasons').delete().eq('id', id));
}

export async function listGoals(learnerId: string): Promise<Goal[]> {
  return check(
    await neon.from('goals').select('id, subject_id, target_percent, created_at')
      .eq('learner_id', learnerId).order('created_at', { ascending: false }),
  ) as Goal[];
}

// A new goal replaces the old one: the newest row for a subject is the one in use.
export async function setGoal(learnerId: string, subjectId: number | null, target: number) {
  check(await neon.from('goals').insert({ learner_id: learnerId, subject_id: subjectId, target_percent: target }));
}

export async function careerFields(): Promise<CareerField[]> {
  const rows = check(
    await neon
      .from('career_fields')
      .select('id, key, name, summary, requirements_note, career_field_subjects(weight, subjects(id, name))')
      .order('name'),
  ) as unknown as (Omit<CareerField, 'career_field_subjects'> & {
    career_field_subjects: { weight: 'core' | 'helpful'; subjects: unknown }[];
  })[];
  // A many-to-one embed arrives as one object; accept a one-item list too.
  return rows.map((r) => ({
    ...r,
    career_field_subjects: r.career_field_subjects.map((c) => ({
      weight: c.weight,
      subjects: (Array.isArray(c.subjects) ? c.subjects[0] : c.subjects) as { id: number; name: string },
    })),
  }));
}
