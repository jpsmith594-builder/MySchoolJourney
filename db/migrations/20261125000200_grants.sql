-- Neon's Data API needs explicit grants. Row level security (in the schema file) decides which
-- rows each signed-in user may touch; these grants only let the role reach the tables at all.
-- Signed-out visitors (role anonymous) get nothing.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant execute on functions to authenticated;
