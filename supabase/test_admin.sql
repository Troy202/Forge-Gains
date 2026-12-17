-- Local test only (plain Postgres): attacks the owner and admin rules.
\ir test_security.sql
reset role;
delete from public.suspended_users; delete from auth.mfa_factors; delete from auth.users; delete from public.audit_log;
\ir community.sql
grant execute on function public.login(text,text), public.expect_fail(text,text), public.expect(boolean,text) to authenticated, anon;
insert into auth.users(id,email,encrypted_password) values
 ('00000000-0000-0000-0000-000000000001','owner@x.com','h'),('00000000-0000-0000-0000-000000000002','helper@x.com','h'),
 ('00000000-0000-0000-0000-000000000003','member@x.com','h'),('00000000-0000-0000-0000-000000000004','other@x.com','h');
insert into public.admins values ('00000000-0000-0000-0000-000000000001', true);
insert into auth.sessions select id from auth.users;
\set owner '00000000-0000-0000-0000-000000000001'
\set helper '00000000-0000-0000-0000-000000000002'
\set member '00000000-0000-0000-0000-000000000003'
\set other '00000000-0000-0000-0000-000000000004'
set role authenticated;
select login('03');
select expect_fail($$select admin_set_role(auth.uid(), true)$$, 'member cannot make self admin');
select expect_fail($$select admin_remove_user('00000000-0000-0000-0000-000000000004', false)$$, 'member cannot remove anyone');
select expect_fail($$select admin_act('00000000-0000-0000-0000-000000000004', 'x')$$, 'internal check cannot be called');
select expect_fail($$select * from admin_activity()$$, 'member cannot read activity');
select expect_fail($$select * from admin_blocked_emails()$$, 'member cannot read blocked list');
select expect_fail($$select * from password_resets$$, 'reset list is hidden');
select expect_fail($$delete from password_resets$$, 'member cannot clear a reset');
select expect_fail($$select password_was_changed()$$, 'trigger function cannot be called');
insert into shared_plans(birth_year,author,title,plan) values (2000,'Mel','Leg day','{"days":[{"type":"legs","items":[]}]}');
select login('01','aal1');
select expect_fail($$select * from admin_list_users()$$, 'owner needs two-step');
select login('01','aal2');
select expect((select count(*) from admin_list_users())=4, 'owner lists accounts');
select expect((select count(*) from admin_list_users('MEMB'))=1, 'search by email');
select expect((select role from admin_list_users('owner@'))='owner', 'owner is labelled');
select admin_set_role(:'helper', true);
select expect((select role from admin_list_users('helper'))='admin', 'owner can make an admin');
select expect_fail($$select admin_remove_user('00000000-0000-0000-0000-000000000001', false)$$, 'owner cannot remove self');
select expect_fail($$select delete_my_account()$$, 'owner account cannot be deleted from the site');
select login('02','aal1');
select expect_fail($$select * from admin_list_users()$$, 'new admin needs two-step too');
select login('02','aal2');
select expect((select count(*) from admin_list_users())=4, 'admin lists accounts');
select expect_fail($$select admin_set_role('00000000-0000-0000-0000-000000000003', true)$$, 'admin cannot make admins');
select expect_fail($$select admin_set_suspended('00000000-0000-0000-0000-000000000001', true)$$, 'admin cannot suspend the owner');
select expect_fail($$select admin_remove_user('00000000-0000-0000-0000-000000000001', true)$$, 'admin cannot remove the owner');
select expect_fail($$select admin_reset_two_step('00000000-0000-0000-0000-000000000001')$$, 'admin cannot reset owner two-step');
select expect_fail($$select admin_require_password_change('00000000-0000-0000-0000-000000000001')$$, 'admin cannot force the owner password');
select login('01','aal2'); select admin_set_role(:'other', true); select login('02','aal2');
select expect_fail($$select admin_remove_user('00000000-0000-0000-0000-000000000004', false)$$, 'admin cannot remove another admin');
select login('01','aal2'); select admin_set_role(:'other', false); select login('02','aal2');
select admin_set_suspended(:'member', true);
select expect((select count(*) from shared_plans)=0, 'suspended member posts are hidden');
select admin_set_suspended(:'member', false);
select expect((select count(*) from shared_plans)=1, 'restoring brings them back');
select admin_require_password_change(:'member');
reset role; select expect((select count(*) from auth.sessions where user_id=:'member')=0, 'forced change signs them out'); set role authenticated;
select login('03');
select expect((select (my_status()->>'must_change')::boolean), 'member is told to change it');
select expect_fail($$insert into shared_plans(birth_year,author,title,plan) values (2000,'Mel','More','{"days":[1]}')$$, 'blocked until the password changes');
reset role; update auth.users set last_sign_in_at=now() where id=:'member'; set role authenticated;
select expect((select (my_status()->>'must_change')::boolean), 'other updates do not lift it');
reset role; update auth.users set encrypted_password='new' where id=:'member'; set role authenticated;
select expect((select not (my_status()->>'must_change')::boolean), 'new password lifts it');
reset role; insert into auth.mfa_factors values (:'member','verified'); set role authenticated;
select login('02','aal2');
select expect((select two_step from admin_list_users('member')), 'two-step shows in the list');
select admin_reset_two_step(:'member');
select expect((select not two_step from admin_list_users('member')), 'two-step reset');
select admin_remove_user(:'member', true);
select expect((select count(*) from admin_list_users('member'))=0 and (select count(*) from shared_plans)=0, 'removal takes the account and its posts');
select expect((select * from admin_blocked_emails())='member@x.com', 'address is blocked');
reset role;
select expect_fail($$insert into auth.users(id,email) values (gen_random_uuid(),'Member@X.com')$$, 'blocked address cannot sign up again');
set role authenticated; select login('01','aal2');
select admin_unblock_email('Member@x.com');
reset role; insert into auth.users(id,email) values (gen_random_uuid(),'member@x.com'); set role authenticated;
select expect((select count(*) from admin_activity() where action='remove_and_block' and actor_email='helper@x.com' and target_email='member@x.com')=1, 'activity log records who did what');
select admin_remove_user(:'helper', false);
select expect((select count(*) from admin_list_users())=3, 'owner can remove an admin');
set role anon; select set_config('test.jwt','',false);
select public.expect_fail($$select * from public.admin_list_users()$$, 'visitors get no admin tools');
select public.expect_fail($$select public.my_status()$$, 'visitors get no status');
