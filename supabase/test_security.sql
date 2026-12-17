-- Local test only (plain Postgres). Stubs Supabase's auth schema, then attacks the rules.
\set ON_ERROR_STOP on
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text, created_at timestamptz default now(), last_sign_in_at timestamptz,
  encrypted_password text, email_confirmed_at timestamptz default now());
create table auth.sessions (user_id uuid references auth.users on delete cascade);
create table auth.mfa_factors (user_id uuid, status text);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;
\ir schema.sql
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-00000000000a','a@x.com'),
 ('00000000-0000-0000-0000-00000000000b','b@x.com'),
 ('00000000-0000-0000-0000-0000000000ad','admin@x.com');
insert into public.admins values ('00000000-0000-0000-0000-0000000000ad');

create function public.login(u text, aal text default 'aal1') returns void language sql as
$$ select set_config('test.jwt', json_build_object('sub','00000000-0000-0000-0000-0000000000'||u,'aal',aal)::text, false) $$;
create function public.expect_fail(q text, label text) returns text language plpgsql as $$
begin execute q; raise exception 'SECURITY HOLE: %', label;
exception when others then
  if sqlerrm like 'SECURITY HOLE%' then raise; end if; return 'PASS ' || label; end $$;
create function public.expect(ok boolean, label text) returns text language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', label; end if; return 'PASS ' || label; end $$;
grant execute on all functions in schema public to authenticated;

set role authenticated;
select login('0a');
select expect_fail($$insert into profiles values (auth.uid(),'kid',extract(year from now())::int-10,'male',150,45,45,'fitness','','beginner',3,'gym')$$, 'young child cannot make a profile');
select expect_fail($$insert into profiles values (auth.uid(),'teen',extract(year from now())::int-15,'male',170,70,60,'lose','','beginner',3,'gym')$$, 'teen cannot set a weight-loss goal');
insert into profiles values (auth.uid(),'teen',extract(year from now())::int-15,'male',170,70,70,'fitness','','beginner',3,'gym');
select expect((select count(*) from profiles)=1, 'teen can make a fitness profile');
insert into workout_groups(id,name,category) values ('10000000-0000-0000-0000-000000000001','Push','push');
insert into food_logs(id,day,meal,name,calories) values (gen_random_uuid(),'2026-12-16','lunch','rice',200);
select login('0b');
select expect((select count(*) from workout_groups)=0 and (select count(*) from food_logs)=0, 'B cannot see A data');
with d as (delete from food_logs returning 1) select expect(count(*)=0, 'B cannot delete A data') from d;
select expect_fail($$insert into food_logs(id,user_id,day,meal,name) values (gen_random_uuid(),'00000000-0000-0000-0000-00000000000a','2026-12-16','lunch','x')$$, 'B cannot write as A');
select expect_fail($$insert into group_items(id,group_id,exercise_id,position,sets) values (gen_random_uuid(),'10000000-0000-0000-0000-000000000001','x',0,3)$$, 'B cannot add to A group');
select expect_fail($$insert into admins values ('00000000-0000-0000-0000-00000000000b')$$, 'user cannot make self admin');
select expect_fail($$select * from audit_log$$, 'audit log is hidden');
select expect_fail($$select * from admin_list_users()$$, 'normal user cannot use admin tools');
select login('0b','aal2');
select expect_fail($$select * from admin_list_users()$$, 'normal user with 2FA still not admin');
select login('ad','aal1');
select expect_fail($$select * from admin_list_users()$$, 'admin without 2FA code is refused');
select login('ad','aal2');
select expect((select count(*) from admin_list_users())=3, 'admin with 2FA can list accounts');
select expect((select count(*) from food_logs)=0, 'admin cannot read private logs');
select admin_set_suspended('00000000-0000-0000-0000-00000000000a', true);
select login('0a');
select expect((select count(*) from food_logs)=0, 'suspended user is locked out');
select login('ad','aal2'); select admin_set_suspended('00000000-0000-0000-0000-00000000000a', false);
reset role; insert into auth.mfa_factors values ('00000000-0000-0000-0000-00000000000a','verified'); set role authenticated;
select login('0a','aal1');
select expect((select count(*) from food_logs)=0, '2FA user with password only sees nothing');
select expect_fail($$select delete_my_account()$$, 'password alone cannot delete a 2FA account');
select login('0a','aal2');
select expect((select count(*) from food_logs)=1, '2FA user with code sees own data');
select delete_my_account();
reset role;
select expect((select count(*) from food_logs)=0 and (select count(*) from workout_groups)=0, 'account deletion removes data');
set role anon; select set_config('test.jwt','',false);
select public.expect_fail($$select * from public.profiles$$, 'signed-out visitor gets nothing');
