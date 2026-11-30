-- Neon's Data API identifies the caller through auth.user_id() (the token's sub claim).
-- Use it when it exists, and fall back to the request.jwt.claims setting on any other Postgres.
-- The security rules call current_user_id() everywhere, so this is the only place that changes.
create or replace function current_user_id() returns text
language plpgsql stable as $$
declare
  v text;
begin
  if to_regprocedure('auth.user_id()') is not null then
    execute 'select auth.user_id()' into v;
    return nullif(v, '');
  end if;
  return nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '');
end $$;
