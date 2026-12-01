export type Learner = { id: string; first_name: string; share_extramurals: boolean; user_id: string | null };
export type Role = 'parent' | 'learner';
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

export type Season = { id: string; enrolment_id: string; first_term: number; last_term: number; role_or_achievement: string | null };
export type Activity = { id: string; name: string; category: string; activity_seasons: Season[] };
export type Goal = { id: string; subject_id: number | null; target_percent: number; created_at: string };
export type CareerField = {
  id: number; key: string; name: string; summary: string; requirements_note: string;
  career_field_subjects: { weight: 'core' | 'helpful'; subjects: { id: number; name: string } }[];
};
