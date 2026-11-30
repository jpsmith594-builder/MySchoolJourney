-- The signed-in role may not have access to Neon's auth schema. This function reads only the
-- caller's own id from the request, so it runs with the owner's rights (security definer) and
-- needs no extra grants. search_path is fixed so it cannot be redirected.
create or replace function current_user_id() returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v text;
begin
  if to_regprocedure('auth.user_id()') is not null then
    execute 'select auth.user_id()' into v;
    return nullif(v, '');
  end if;
  return nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '');
end $$;
