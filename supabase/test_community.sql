-- Local test only (plain Postgres): attacks the community plan and photo limit rules.
\ir test_security.sql
reset role;
\ir community.sql
\ir photo_limit.sql
grant execute on function public.login(text,text), public.expect_fail(text,text), public.expect(boolean,text) to authenticated, anon;
delete from public.suspended_users; delete from auth.mfa_factors;
insert into auth.users(id,email) values ('00000000-0000-0000-0000-00000000000a','a@x.com'),('00000000-0000-0000-0000-00000000000c','c@x.com'),('00000000-0000-0000-0000-00000000000d','d@x.com') on conflict do nothing;
set role authenticated;
select login('0a');
insert into shared_plans(birth_year,author,title,plan) values (2000,'Ann','Leg day','{"days":[{"type":"legs","items":[]}]}');
select expect((select count(*) from shared_plans)=1, 'member can post');
select expect_fail($$insert into shared_plans(birth_year,author,title,plan) values (extract(year from now())::int-12,'Kid','Plan','{"days":[1]}')$$, 'under 14 cannot post');
select expect_fail($$insert into shared_plans(birth_year,author,title,plan) values (2000,'Ann','see www.spam.com','{"days":[1]}')$$, 'links refused');
select expect_fail($$insert into shared_plans(birth_year,author,title,about,plan) values (2000,'Ann','Plan','call 256-555-0134','{"days":[1]}')$$, 'phone numbers refused');
select expect_fail($$insert into shared_plans(user_id,birth_year,author,title,plan) values ('00000000-0000-0000-0000-00000000000b',2000,'Bob','Fake','{"days":[1]}')$$, 'cannot post as someone else');
select expect_fail($$select user_id from shared_plans$$, 'owners are not readable');
select expect_fail($$select birth_year from shared_plans$$, 'birth years are not readable');
select expect_fail($$update shared_plans set title='Changed'$$, 'plans cannot be edited');
select expect_fail($$select * from plan_reports$$, 'reports are not readable');
select expect_fail($$select * from admin_reported_plans()$$, 'members cannot use admin tools');
select login('0b');
with d as (delete from shared_plans returning 1) select expect(count(*)=0, 'B cannot delete A plan') from d;
select expect((select count(*) from my_shared_plans())=0, 'B owns nothing');
insert into plan_reports(plan_id) select id from shared_plans;
select expect_fail($$insert into plan_reports(plan_id) select id from shared_plans$$, 'one report per member');
select login('0c'); insert into plan_reports(plan_id) select id from shared_plans;
select expect((select count(*) from shared_plans)=1, 'two reports do not hide it');
select login('0d'); insert into plan_reports(plan_id) select id from shared_plans;
select expect((select count(*) from shared_plans)=0, 'three reports hide it');
select login('ad','aal1');
select expect_fail($$select * from admin_reported_plans()$$, 'admin needs the second step');
select login('ad','aal2');
select admin_review_plan(id,true) from admin_reported_plans();
select expect((select count(*) from shared_plans)=1, 'admin can restore');
select login('0a');
do $$ begin for i in 1..9 loop insert into public.shared_plans(birth_year,author,title,plan) values (2000,'Ann','Plan '||i,'{"days":[1]}'); end loop; end $$;
select expect_fail($$insert into shared_plans(birth_year,author,title,plan) values (2000,'Ann','One too many','{"days":[1]}')$$, 'ten plans at most');
with d as (delete from shared_plans where title='Plan 1' returning 1) select expect(count(*)=1, 'owner can delete') from d;
select expect((select count(*) from generate_series(1,25) g where use_photo_credit())=20, 'twenty photo readings a day');
select expect_fail($$select * from photo_uses$$, 'photo counts are private');
set role anon;
select expect((select count(*) from shared_plans)=9, 'visitors can read');
select expect_fail($$insert into shared_plans(birth_year,author,title,plan) values (2000,'x y','Anon','{"days":[1]}')$$, 'visitors cannot post');
select expect_fail($$delete from shared_plans$$, 'visitors cannot delete');
select expect_fail($$select use_photo_credit()$$, 'visitors get no photo readings');
