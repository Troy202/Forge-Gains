-- Forge Gainz database. Run once in the Supabase SQL Editor.
-- Every table has Row Level Security: a signed-in user can only touch their own rows.

create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create table public.suspended_users (user_id uuid primary key references auth.users on delete cascade);
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid not null, action text not null, target uuid,
  at timestamptz not null default now()
);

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
  foreach t in array array['admins','suspended_users','audit_log']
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

create function public.my_status() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'admin', exists (select 1 from public.admins a where a.user_id = auth.uid()),
    'suspended', exists (select 1 from public.suspended_users s where s.user_id = auth.uid()))
$$;

create function public.admin_list_users()
returns table (id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, suspended boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  insert into public.audit_log (actor, action) values (auth.uid(), 'list_users');
  return query select u.id, u.email::text, u.created_at, u.last_sign_in_at,
    exists (select 1 from public.suspended_users s where s.user_id = u.id)
    from auth.users u order by u.created_at desc limit 500;
end $$;

create function public.admin_set_suspended(target uuid, suspend boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if exists (select 1 from public.admins a where a.user_id = target) then
    raise exception 'administrators cannot be suspended';
  end if;
  if suspend then
    insert into public.suspended_users values (target) on conflict do nothing;
  else
    delete from public.suspended_users s where s.user_id = target;
  end if;
  insert into public.audit_log (actor, action, target)
    values (auth.uid(), case when suspend then 'suspend' else 'restore' end, target);
end $$;

-- In-app account deletion (required by the App Store).
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  delete from auth.users u where u.id = auth.uid();
end $$;

revoke execute on function public.access_ok(), public.is_admin(), public.my_status(),
  public.admin_list_users(), public.admin_set_suspended(uuid, boolean), public.delete_my_account()
  from public, anon;
grant execute on function public.access_ok(), public.is_admin(), public.my_status(),
  public.admin_list_users(), public.admin_set_suspended(uuid, boolean), public.delete_my_account()
  to authenticated;
