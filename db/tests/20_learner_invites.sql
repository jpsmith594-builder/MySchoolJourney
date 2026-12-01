\set ON_ERROR_STOP on
\set parent  '''Inv000000000000000000000000000P1'''
\set parent2 '''Inv000000000000000000000000000P2'''
\set kid     '''Inv000000000000000000000000000K1'''
\set kid2    '''Inv000000000000000000000000000K2'''
\set L1 '''bbbbbbbb-0000-0000-0000-000000000001'''

insert into profiles(id,display_name,role) values (:parent,'P1','parent'),(:parent2,'P2','parent'),(:kid,'Kid','learner'),(:kid2,'Kid2','learner');
insert into learners(id,first_name,created_by) values (:L1,'Thandi',:parent);

set role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :parent)::text, false);

-- I1 guardian cannot write user_id directly
do $$ begin
  begin update learners set user_id = 'Inv000000000000000000000000000K1' where id='bbbbbbbb-0000-0000-0000-000000000001';
    raise exception 'I1 FAILED: guardian set user_id directly';
  exception when insufficient_privilege then raise notice 'I1 ok: user_id cannot be written directly'; end;
  update learners set first_name='Thandi N' where id='bbbbbbbb-0000-0000-0000-000000000001';
  begin update profiles set role='learner' where id='Inv000000000000000000000000000P1';
    raise exception 'I1b FAILED: role changed';
  exception when insufficient_privilege then raise notice 'I1b ok: profile role is fixed'; end;
end $$;

-- I2 another parent cannot create an invite
select set_config('request.jwt.claims', json_build_object('sub', :parent2)::text, false);
do $$ begin
  begin perform create_learner_invite('bbbbbbbb-0000-0000-0000-000000000001');
    raise exception 'I2 FAILED';
  exception when insufficient_privilege then raise notice 'I2 ok: a stranger cannot invite'; end;
end $$;

-- I3 guardian creates a code; only the hash is stored; code claims once
select set_config('request.jwt.claims', json_build_object('sub', :parent)::text, false);
select create_learner_invite(:L1) as code \gset
select set_config('t.code', :'code', false);
do $$ begin
  assert length(current_setting('t.code')) = 8, 'I3 code length';
  assert (select count(*) from learner_invites) = 1, 'I3 guardian sees invite';
  assert not exists (select 1 from learner_invites where code_hash = current_setting('t.code')), 'I3 code stored in plain';
  begin insert into learner_invites(learner_id,created_by,code_hash,expires_at) values ('bbbbbbbb-0000-0000-0000-000000000001','Inv000000000000000000000000000P1','x',now());
    raise exception 'I3b FAILED: direct invite insert';
  exception when insufficient_privilege then raise notice 'I3 ok: code is hashed, invites are only made through the function'; end;
end $$;

-- I4 wrong code, parent account, then right code
select set_config('request.jwt.claims', json_build_object('sub', :kid)::text, false);
do $$ begin
  begin perform claim_learner_invite('WRONGCDE'); raise exception 'I4 FAILED: bad code worked';
  exception when sqlstate 'P0002' then raise notice 'I4 ok: wrong code refused'; end;
end $$;
select set_config('request.jwt.claims', json_build_object('sub', :parent2)::text, false);
do $$ begin
  begin perform claim_learner_invite(current_setting('t.code')); raise exception 'I4b FAILED: parent claimed';
  exception when insufficient_privilege then raise notice 'I4b ok: a parent account cannot claim'; end;
end $$;
select set_config('request.jwt.claims', json_build_object('sub', :kid)::text, false);
select claim_learner_invite(lower(:'code')) as lid \gset
select set_config('t.lid', :'lid', false);
do $$ begin
  assert current_setting('t.lid')::uuid = 'bbbbbbbb-0000-0000-0000-000000000001', 'I5 wrong learner';
  assert (select count(*) from learners where user_id = 'Inv000000000000000000000000000K1') = 1, 'I5 not linked';
  assert (select count(*) from term_results) = 0, 'I5 sanity';
  raise notice 'I5 ok: learner claims the code (case-insensitive) and sees their own record';
end $$;

-- I6 single use; second learner cannot reuse; already linked learner cannot claim another
select set_config('request.jwt.claims', json_build_object('sub', :kid2)::text, false);
do $$ begin
  begin perform claim_learner_invite(current_setting('t.code')); raise exception 'I6 FAILED: reused';
  exception when sqlstate 'P0002' then raise notice 'I6 ok: a code works once'; end;
end $$;

-- I7 no new invite while a login exists
select set_config('request.jwt.claims', json_build_object('sub', :parent)::text, false);
do $$ begin
  begin perform create_learner_invite('bbbbbbbb-0000-0000-0000-000000000001'); raise exception 'I7 FAILED: invite for linked learner';
  exception when sqlstate 'P0001' then raise notice 'I7 ok: no invite while a login exists'; end;
end $$;

-- I8 guardian unlinks; old login loses access; consent withdrawn
select unlink_learner_login(:L1);
select set_config('request.jwt.claims', json_build_object('sub', :kid)::text, false);
do $$ begin
  assert (select count(*) from learners) = 0, 'I8 unlinked learner still sees the record';
  raise notice 'I8 ok: after unlinking the old login sees nothing';
end $$;
reset role;
do $$ begin
  assert (select withdrawn_at is not null from consents where purpose='learner_account' and learner_id='bbbbbbbb-0000-0000-0000-000000000001'), 'I8b consent not withdrawn';
end $$;

-- I9 expired code refused; re-invite works for a different login
set role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :parent)::text, false);
select create_learner_invite(:L1) as c2 \gset
select set_config('t.c2', :'c2', false);
reset role;
update learner_invites set expires_at = now() - interval '1 minute' where used_at is null;
set role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :kid2)::text, false);
do $$ begin
  begin perform claim_learner_invite(current_setting('t.c2')); raise exception 'I9 FAILED: expired code worked';
  exception when sqlstate 'P0002' then raise notice 'I9 ok: expired code refused'; end;
end $$;
select set_config('request.jwt.claims', json_build_object('sub', :parent)::text, false);
select create_learner_invite(:L1) as c3 \gset
select set_config('t.c3', :'c3', false);
select set_config('request.jwt.claims', json_build_object('sub', :kid2)::text, false);
select claim_learner_invite(:'c3') is not null as ok \gset
do $$ begin
  assert (select count(*) from learners where user_id='Inv000000000000000000000000000K2')=1, 'I9b relink failed';
  raise notice 'I9 ok: a new code links a different login after unlinking';
end $$;
reset role;
