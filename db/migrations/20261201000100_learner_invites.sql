-- Learner logins.
-- A guardian creates a single-use invite code; the learner signs up with a learner profile and
-- claims it. Nobody can write learners.user_id directly: only claim/unlink below can.

-- 1. Lock the sensitive columns. Row level security says WHICH rows may be updated; these
--    column grants say WHICH columns. user_id, created_by and id are no longer writable.
revoke update on learners from authenticated;
grant update (first_name, share_extramurals) on learners to authenticated;
revoke update on profiles from authenticated;
grant update (display_name) on profiles to authenticated;   -- role cannot be switched afterwards

-- 2. Invites. Only a hash of the code is stored.
create table learner_invites (
  id         uuid primary key default gen_random_uuid(),
  learner_id uuid not null references learners(id) on delete cascade,
  created_by text not null references profiles(id),
  code_hash  text not null unique,
  expires_at timestamptz not null,
  used_at    timestamptz,
  used_by    text references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table learner_invites enable row level security;
create policy invites_select on learner_invites for select using (is_guardian(learner_id));
revoke all on learner_invites from authenticated;
grant select on learner_invites to authenticated;

create or replace function invite_hash(p_code text) returns text
language sql immutable as $$
  select encode(sha256(convert_to(upper(regexp_replace(coalesce(p_code,''), '[^A-Za-z0-9]', '', 'g')), 'UTF8')), 'hex');
$$;

-- 3. Guardian creates a code (shown once). Earlier unused codes for that learner stop working.
create or replace function create_learner_invite(p_learner uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text := '';
  i int;
begin
  if current_user_id() is null or not is_guardian(p_learner, true) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if exists (select 1 from learners where id = p_learner and user_id is not null) then
    raise exception 'this learner already has a login' using errcode = 'P0001';
  end if;
  for i in 1..8 loop
    v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  update learner_invites set expires_at = now() where learner_id = p_learner and used_at is null and expires_at > now();
  insert into learner_invites (learner_id, created_by, code_hash, expires_at)
  values (p_learner, current_user_id(), invite_hash(v_code), now() + interval '7 days');
  return v_code;
end $$;

-- 4. Learner claims a code. Returns the learner id.
create or replace function claim_learner_invite(p_code text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me text := current_user_id();
  inv learner_invites%rowtype;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from profiles where id = me and role = 'learner') then
    raise exception 'only a learner account can use an invite' using errcode = '42501';
  end if;
  if exists (select 1 from learners where user_id = me) then
    raise exception 'this account is already linked' using errcode = 'P0001';
  end if;
  select * into inv from learner_invites
   where code_hash = invite_hash(p_code) and used_at is null and expires_at > now()
   for update;
  if not found then raise exception 'invalid or expired code' using errcode = 'P0002'; end if;
  update learners set user_id = me where id = inv.learner_id and user_id is null;
  if not found then raise exception 'this learner already has a login' using errcode = 'P0001'; end if;
  update learner_invites set used_at = now(), used_by = me where id = inv.id;
  insert into consents (learner_id, guardian_id, purpose, policy_version)
  values (inv.learner_id, inv.created_by, 'learner_account', 'v1');
  return inv.learner_id;
end $$;

-- 5. Guardian removes the learner's login (the record stays with the family).
create or replace function unlink_learner_login(p_learner uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if current_user_id() is null or not is_guardian(p_learner, true) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update learners set user_id = null where id = p_learner;
  update consents set withdrawn_at = now()
   where learner_id = p_learner and purpose = 'learner_account' and withdrawn_at is null;
end $$;

grant execute on function create_learner_invite(uuid), claim_learner_invite(text), unlink_learner_login(uuid) to authenticated;
revoke execute on function create_learner_invite(uuid), claim_learner_invite(text), unlink_learner_login(uuid) from public;
