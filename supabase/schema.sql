-- Forge Gainz database. Run once in the Supabase SQL Editor.
-- Every table has Row Level Security: a signed-in user can only touch their own rows.

-- Admins help run the site. The one owner also decides who is an admin.
create table public.admins (user_id uuid primary key references auth.users on delete cascade, owner boolean not null default false);
create unique index one_owner on public.admins (owner) where owner;
create table public.suspended_users (user_id uuid primary key references auth.users on delete cascade);
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid not null, action text not null, target uuid, target_email text,
  at timestamptz not null default now()
);

-- Accounts an admin has told to choose a new password. They see nothing until they do.
create table public.password_resets (user_id uuid primary key references auth.users on delete cascade);
create table public.blocked_emails (email text primary key, at timestamptz not null default now());

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  display_name text not null check (length(display_name) between 1 and 60),
  birth_year int not null check (birth_year between 1900 and 2100),
  sex text not null check (sex in ('male','female','unspecified')),
  height_cm numeric not null check (height_cm between 100 and 250),
  weight_kg numeric not null check (weight_kg between 30 and 350),
  goal_weight_kg numeric not null check (goal_weight_kg between 30 and 350),
  goal text not null check (goal in ('lose','muscle','strength','fitness','maintain')),
  reason text not null default '' check (length(reason) <= 500),
  experience text not null check (experience in ('beginner','intermediate','advanced')),
  days_per_week int not null check (days_per_week between 2 and 6),
  equipment text not null check (equipment in ('gym','dumbbells','bodyweight')),
  split_pref text not null default 'auto' check (split_pref in ('auto','ppl','bro','upper_lower','full'))
);

-- Age rules, enforced on the server too: no accounts for young children, no weight-loss goal for teens.
create function public.check_age() returns trigger language plpgsql set search_path = '' as $$
declare years int := extract(year from now())::int - new.birth_year;
begin
  if years < 14 then raise exception 'account holder is too young'; end if;
  if years <= 18 and (new.goal = 'lose' or new.goal_weight_kg <> new.weight_kg) then
    raise exception 'weight goals are not available under 19';
  end if;
  return new;
end $$;
create trigger profiles_age before insert or update on public.profiles
  for each row execute function public.check_age();

create table public.workout_groups (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(name) between 1 and 60),
  category text not null check (length(category) <= 30),
  split_name text not null default '' check (length(split_name) <= 60),
  unique (id, user_id)
);
create table public.group_items (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
  group_id uuid not null,
  exercise_id text not null check (length(exercise_id) <= 120),
  position int not null, sets int not null check (sets between 1 and 20),
  reps int check (reps between 1 and 200), seconds int check (seconds between 1 and 14400),
  foreign key (group_id, user_id) references public.workout_groups (id, user_id) on delete cascade
);
create table public.day_items (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null, label text not null default '' check (length(label) <= 60),
  exercise_id text not null check (length(exercise_id) <= 120),
  position int not null, sets int not null check (sets between 1 and 20),
  reps int check (reps between 1 and 200), seconds int check (seconds between 1 and 14400)
);
create table public.workout_sessions (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null, started_at timestamptz not null default now(), ended_at timestamptz,
  unique (id, user_id)
);
create table public.set_logs (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
  session_id uuid not null, exercise_id text not null check (length(exercise_id) <= 120),
  set_number int not null check (set_number between 1 and 100),
  reps int check (reps between 0 and 1000), weight_kg numeric check (weight_kg between 0 and 700),
  seconds int check (seconds between 0 and 86400),
  foreign key (session_id, user_id) references public.workout_sessions (id, user_id) on delete cascade
);
create table public.food_logs (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  meal text not null check (meal in ('breakfast','lunch','dinner','snack','drink')),
  name text not null check (length(name) between 1 and 120),
  calories numeric not null default 0 check (calories between 0 and 20000),
  protein_g numeric not null default 0 check (protein_g between 0 and 2000),
  carbs_g numeric not null default 0 check (carbs_g between 0 and 2000),
  fat_g numeric not null default 0 check (fat_g between 0 and 2000),
  water_ml numeric not null default 0 check (water_ml between 0 and 10000)
);
create index on public.day_items (user_id, day);
create index on public.food_logs (user_id, day);
create index on public.set_logs (user_id, exercise_id);

-- Blocks suspended users, and requires the 2FA code from anyone who has turned 2FA on.
create function public.access_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and not exists (select 1 from public.suspended_users s where s.user_id = auth.uid())
    and not exists (select 1 from public.password_resets p where p.user_id = auth.uid())
    and ( coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
          or not exists (select 1 from auth.mfa_factors f
                         where f.user_id = auth.uid() and f.status = 'verified') )
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','workout_groups','group_items','day_items','workout_sessions','set_logs','food_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create policy gate on public.%I as restrictive for all to authenticated using (public.access_ok()) with check (public.access_ok())', t);
  end loop;
  -- No policies and no grants: the app can never read or write these directly.
  foreach t in array array['admins','suspended_users','audit_log','password_resets','blocked_emails']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------- Administrator ----------
-- Admin power exists only when the account is listed in admins AND passed 2FA this session.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
     and coalesce(auth.jwt()->>'aal','') = 'aal2'
     and public.access_ok()
$$;

create function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() and exists (select 1 from public.admins a where a.user_id = auth.uid() and a.owner)
$$;

-- Used to hide the public posts of suspended members.
create function public.is_suspended(who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.suspended_users s where s.user_id = who)
$$;

create function public.my_status() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'admin', exists (select 1 from public.admins a where a.user_id = auth.uid()),
    'owner', exists (select 1 from public.admins a where a.user_id = auth.uid() and a.owner),
    'suspended', exists (select 1 from public.suspended_users s where s.user_id = auth.uid()),
    'must_change', exists (select 1 from public.password_resets p where p.user_id = auth.uid()))
$$;

create function public.admin_list_users(search text default '')
returns table (id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, suspended boolean,
  role text, two_step boolean, must_change boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  insert into public.audit_log (actor, action) values (auth.uid(), 'list_users');
  return query select u.id, u.email::text, u.created_at, u.last_sign_in_at,
    public.is_suspended(u.id),
    coalesce((select case when a.owner then 'owner' else 'admin' end from public.admins a where a.user_id = u.id), 'member'),
    exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified'),
    exists (select 1 from public.password_resets p where p.user_id = u.id)
    from auth.users u
    where coalesce(search, '') = '' or position(lower(search) in lower(u.email)) > 0
    order by u.created_at desc limit 500;
end $$;

-- Every admin action goes through this check, and is written to the activity log.
-- Nobody acts on themselves or on the owner, and only the owner acts on another admin.
create function public.admin_act(target uuid, what text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if target = auth.uid() then raise exception 'you cannot do that to your own account'; end if;
  if not exists (select 1 from auth.users u where u.id = target) then raise exception 'no such account'; end if;
  if exists (select 1 from public.admins a where a.user_id = target and a.owner) then raise exception 'the owner cannot be changed'; end if;
  if not public.is_owner() and exists (select 1 from public.admins a where a.user_id = target) then
    raise exception 'only the owner can act on an administrator';
  end if;
  insert into public.audit_log (actor, action, target, target_email)
    select auth.uid(), what, u.id, u.email from auth.users u where u.id = target;
end $$;

create function public.admin_set_suspended(target uuid, suspend boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_act(target, case when suspend then 'suspend' else 'restore' end);
  if suspend then
    insert into public.suspended_users values (target) on conflict do nothing;
    delete from auth.sessions x where x.user_id = target;
  else
    delete from public.suspended_users s where s.user_id = target;
  end if;
end $$;

create function public.admin_set_role(target uuid, make_admin boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'only the owner can change roles' using errcode = '42501'; end if;
  perform public.admin_act(target, case when make_admin then 'make_admin' else 'remove_admin' end);
  if make_admin then
    if public.is_suspended(target) then raise exception 'restore the account first'; end if;
    insert into public.admins (user_id) values (target) on conflict do nothing;
  else
    delete from public.admins a where a.user_id = target;
  end if;
end $$;

-- Deletes the account and everything it saved or posted. With block, the address cannot sign up again.
create function public.admin_remove_user(target uuid, block boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_act(target, case when block then 'remove_and_block' else 'remove' end);
  if block then
    insert into public.blocked_emails (email) select lower(u.email) from auth.users u where u.id = target and u.email is not null
      on conflict do nothing;
  end if;
  delete from auth.users u where u.id = target;
end $$;

create function public.admin_require_password_change(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_act(target, 'require_new_password');
  insert into public.password_resets values (target) on conflict do nothing;
  delete from auth.sessions x where x.user_id = target;
end $$;

-- For someone who lost their authenticator. Confirm who is asking before you use it.
create function public.admin_reset_two_step(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_act(target, 'reset_two_step');
  delete from auth.mfa_factors f where f.user_id = target;
  delete from auth.sessions x where x.user_id = target;
end $$;

create function public.admin_blocked_emails() returns setof text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query select b.email from public.blocked_emails b order by b.at desc limit 500;
end $$;
create function public.admin_unblock_email(address text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  delete from public.blocked_emails b where b.email = lower(address);
  insert into public.audit_log (actor, action, target_email) values (auth.uid(), 'unblock', lower(address));
end $$;

create function public.admin_activity() returns table (at timestamptz, actor_email text, action text, target_email text)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query select l.at, coalesce((select u.email::text from auth.users u where u.id = l.actor), 'removed account'), l.action, l.target_email
    from public.audit_log l where l.action <> 'list_users' order by l.id desc limit 100;
end $$;

create function public.refuse_blocked_email() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.blocked_emails b where b.email = lower(new.email)) then raise exception 'this address cannot sign up'; end if;
  return new;
end $$;
create trigger refuse_blocked_email before insert or update of email on auth.users
  for each row execute function public.refuse_blocked_email();

-- A changed password lifts the requirement. Nothing else does.
create function public.password_was_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.encrypted_password is distinct from old.encrypted_password then
    delete from public.password_resets p where p.user_id = new.id;
  end if;
  return new;
end $$;
create trigger password_was_changed after update of encrypted_password on auth.users
  for each row execute function public.password_was_changed();

-- In-app account deletion (required by the App Store).
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if exists (select 1 from public.admins a where a.user_id = auth.uid() and a.owner) then
    raise exception 'the owner account cannot be deleted here';
  end if;
  delete from auth.users u where u.id = auth.uid();
end $$;

do $$
declare f text;
begin
  foreach f in array array['access_ok()','is_admin()','is_owner()','is_suspended(uuid)','my_status()','admin_list_users(text)','admin_act(uuid,text)',
    'admin_set_suspended(uuid,boolean)','admin_set_role(uuid,boolean)','admin_remove_user(uuid,boolean)','admin_require_password_change(uuid)',
    'admin_reset_two_step(uuid)','admin_blocked_emails()','admin_unblock_email(text)','admin_activity()','delete_my_account()',
    'refuse_blocked_email()','password_was_changed()']
  loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    -- admin_act and the two triggers are only ever run by the database itself.
    if f not in ('admin_act(uuid,text)','refuse_blocked_email()','password_was_changed()') then
      execute format('grant execute on function public.%s to authenticated', f);
    end if;
  end loop;
end $$;
grant execute on function public.is_suspended(uuid) to anon;
