-- Run AFTER you have created your account in the app. Replace the email.
insert into public.admins (user_id)
select id from auth.users where email = 'YOUR-EMAIL@example.com';
-- Should return exactly one row (you):
select u.email from public.admins a join auth.users u on u.id = a.user_id;
