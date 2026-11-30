export type Learner = { id: string; first_name: string };
export type Enrolment = { id: string; calendar_year: number; grade: number; school_name: string | null };
export type Subject = {
  id: number;
  name: string;
  short_name: string;
  category: string;
  created_for_learner: string | null;
};
export type TermAverage = {
  learner_id: string;
  calendar_year: number;
  grade: number;
  term: number;
  average_percent: number | null;
  average_excluding_lo: number | null;
  subjects_counted: number;
};
export type MarkRow = { subject: Subject; value: string };
export type Mark = {
  calendar_year: number;
  grade: number;
  term: number;
  subject_id: number;
  subject_name: string;
  mark_percent: number;
  change_since_previous_term: number | null;
};
