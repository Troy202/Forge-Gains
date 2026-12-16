-- Local test only (plain Postgres): stubs Supabase auth, then attacks the web sync table.
\ir test_security.sql
reset role;
\ir web_sync.sql
grant execute on function public.login(text,text), public.expect_fail(text,text), public.expect(boolean,text) to authenticated, anon;
delete from public.suspended_users; delete from auth.mfa_factors;
insert into auth.users(id,email) values ('00000000-0000-0000-0000-00000000000a','a@x.com') on conflict do nothing;
set role authenticated;
select login('0a');
insert into web_data(birth_year,data) values (2000,'{"fg.log":[]}');
select expect((select count(*) from web_data)=1, 'owner can save and read a copy');
select expect_fail($$update web_data set birth_year=extract(year from now())::int-10$$, 'under 14 refused');
select expect_fail($$update web_data set data='[1]'$$, 'data must be an object');
select login('0b');
select expect((select count(*) from web_data)=0, 'B cannot see A copy');
with d as (delete from web_data returning 1) select expect(count(*)=0, 'B cannot delete A copy') from d;
with u as (update web_data set data='{}' returning 1) select expect(count(*)=0, 'B cannot change A copy') from u;
select expect_fail($$insert into web_data(user_id,birth_year,data) values ('00000000-0000-0000-0000-00000000000a',2000,'{}')$$, 'B cannot write as A');
reset role;
insert into auth.mfa_factors values ('00000000-0000-0000-0000-00000000000a','verified');
set role authenticated;
select login('0a','aal1');
select expect((select count(*) from web_data)=0, 'two-step users need the second step');
select login('0a','aal2');
select expect((select count(*) from web_data)=1, 'passes with the second step');
set role anon;
select expect_fail($$select * from web_data$$, 'visitors cannot read');
