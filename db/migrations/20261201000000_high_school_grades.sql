-- My School Journey is a high school app: only Grades 8 to 12 can be recorded.
-- The CAPS subject list still covers every phase, so nothing is lost if the scope widens later.
alter table enrolments
  add constraint enrolments_high_school_grades check (grade between 8 and 12);
