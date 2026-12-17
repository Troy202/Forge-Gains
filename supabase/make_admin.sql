-- Makes your account the owner. Do this once, AFTER you have signed up on the site and confirmed your email.
-- Turn on two-step sign-in on the Account page first. This does nothing until you have, so that a
-- stolen password can never be enough to take over the owner account.
-- Replace the email below, then run in the Supabase SQL Editor.
insert into public.admins (user_id, owner)
select id, true from auth.users where lower(email) = lower('YOUR-EMAIL@example.com') and email_confirmed_at is not null
  and exists (select 1 from auth.mfa_factors f where f.user_id = auth.users.id and f.status = 'verified')
on conflict (user_id) do update set owner = true;
-- Should return exactly one row (you). No rows means the email is wrong, not confirmed, or two-step sign-in is off.
select u.email from public.admins a join auth.users u on u.id = a.user_id where a.owner;
