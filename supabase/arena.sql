-- Arena: the Daily Hammer scoreboard and Crews. Run after schema.sql and pr_board.sql.
-- Members 14 and up by birth year, same rule as the PR board and accounts. Self-reported. No contact details in names.
-- Every table is closed to the API. All reads and writes go through the functions below.

/* ---------- Daily Hammer scores ---------- */
create table public.daily_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  birth_year int not null check (birth_year between 1900 and 2100),
  author text not null check (char_length(btrim(author)) between 2 and 24),
  day date not null,
  -- reps: AMRAP-style, higher wins. time: seconds, lower wins.
  kind text not null check (kind in ('reps','time')),
  score int not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, day),
  constraint daily_no_contacts check (author !~* '(https?://|www\.|[^\s]+@[^\s]+\.[a-z]{2,}|[0-9][0-9 ().-]{8,}[0-9])'),
  constraint daily_believable check (case kind when 'reps' then score between 1 and 2000 when 'time' then score between 20 and 7200 else false end)
);
create table public.daily_reports (
  score_id uuid not null references public.daily_scores on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (score_id, user_id)
);
alter table public.daily_scores enable row level security;
alter table public.daily_reports enable row level security;
revoke all on public.daily_scores, public.daily_reports from anon, authenticated;
grant select (id, author, day, kind, score) on public.daily_scores to anon, authenticated;
grant insert (score_id) on public.daily_reports to authenticated;
create policy daily_read on public.daily_scores for select to anon, authenticated using (not hidden and not public.is_suspended(user_id));
create policy daily_report_own on public.daily_reports for insert to authenticated with check (user_id = auth.uid() and public.access_ok());

create function public.post_daily_score(p_birth_year int, p_author text, p_day date, p_kind text, p_score int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_birth_year is null or extract(year from now())::int - p_birth_year < 14 then raise exception 'the scoreboard needs an account holder 14 or older'; end if;
  -- Only today (give or take a day for time zones). No back-filling old days.
  if p_day is null or p_day < current_date - 1 or p_day > current_date + 1 then raise exception 'check the date'; end if;
  -- One score per day. A hidden one stays hidden and cannot be replaced.
  insert into public.daily_scores as s (user_id, birth_year, author, day, kind, score)
    values (auth.uid(), p_birth_year, p_author, p_day, p_kind, p_score)
  on conflict (user_id, day) do update set author = excluded.author, birth_year = excluded.birth_year, kind = excluded.kind, score = excluded.score
    where not s.hidden;
end $$;
create function public.hide_daily_score() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.daily_scores set hidden = true
    where id = new.score_id and (select count(*) from public.daily_reports r where r.score_id = new.score_id) >= 3;
  return new;
end $$;
create trigger daily_reports_hide after insert on public.daily_reports for each row execute function public.hide_daily_score();
create function public.admin_reported_daily() returns table (id uuid, author text, day date, kind text, score int, hidden boolean, reports bigint)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query select s.id, s.author, s.day, s.kind, s.score, s.hidden, count(r.user_id)
    from public.daily_scores s join public.daily_reports r on r.score_id = s.id group by s.id;
end $$;
create function public.admin_review_daily(target uuid, keep boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if keep then
    delete from public.daily_reports where score_id = target;
    update public.daily_scores set hidden = false where id = target;
  else delete from public.daily_scores where id = target; end if;
end $$;

/* ---------- Crews: small invite-only groups with a weekly weight-moved race ---------- */
create table public.crews (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 3 and 30),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  max_members int not null default 12 check (max_members in (2, 12)),
  created_at timestamptz not null default now(),
  constraint crew_no_contacts check (name !~* '(https?://|www\.|[^\s]+@[^\s]+\.[a-z]{2,}|[0-9][0-9 ().-]{8,}[0-9])')
);
create table public.crew_members (
  crew_id uuid not null references public.crews on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  nick text not null check (char_length(btrim(nick)) between 2 and 20),
  joined_at timestamptz not null default now(),
  primary key (crew_id, user_id),
  unique (crew_id, nick),
  constraint nick_no_contacts check (nick !~* '(https?://|www\.|[^\s]+@[^\s]+\.[a-z]{2,}|[0-9][0-9 ().-]{8,}[0-9])')
);
create table public.crew_weeks (
  crew_id uuid not null,
  user_id uuid not null,
  week date not null check (extract(isodow from week) = 1),
  vol_lb int not null check (vol_lb between 0 and 400000),
  sessions int not null check (sessions between 0 and 21),
  primary key (crew_id, user_id, week),
  foreign key (crew_id, user_id) references public.crew_members on delete cascade
);
-- Training partners: a crew of two can stamp the days they trained. Only the day and the member are stored.
create table public.crew_days (
  crew_id uuid not null,
  user_id uuid not null,
  day date not null,
  primary key (crew_id, user_id, day),
  foreign key (crew_id, user_id) references public.crew_members on delete cascade
);
-- Wrong join codes are counted so codes cannot be guessed.
create table public.crew_fails (user_id uuid not null, at timestamptz not null default now());
alter table public.crews enable row level security;
alter table public.crew_members enable row level security;
alter table public.crew_weeks enable row level security;
alter table public.crew_fails enable row level security;
alter table public.crew_days enable row level security;
revoke all on public.crews, public.crew_members, public.crew_weeks, public.crew_fails, public.crew_days from anon, authenticated;

create function public.crew_adult(p_birth_year int) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_birth_year is null or extract(year from now())::int - p_birth_year < 14 then raise exception 'crews need an account holder 14 or older'; end if;
end $$;

create function public.create_crew(p_name text, p_nick text, p_birth_year int, p_partner boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare c text; i int := 0; cid uuid;
begin
  perform public.crew_adult(p_birth_year);
  if (select count(*) from public.crew_members where user_id = auth.uid()) >= 3 then raise exception 'you can be in 3 crews'; end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 8));
    exit when not exists (select 1 from public.crews where code = c);
    i := i + 1; if i > 20 then raise exception 'try again'; end if;
  end loop;
  insert into public.crews (owner_id, name, code, max_members) values (auth.uid(), btrim(p_name), c, case when coalesce(p_partner, false) then 2 else 12 end) returning id into cid;
  insert into public.crew_members (crew_id, user_id, nick) values (cid, auth.uid(), btrim(p_nick));
  return c;
end $$;

-- Returns the crew id, or null when the code is wrong (null, not an error, so the miss is still recorded).
create function public.join_crew(p_code text, p_nick text, p_birth_year int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  perform public.crew_adult(p_birth_year);
  delete from public.crew_fails where at < now() - interval '1 day';
  if (select count(*) from public.crew_fails where user_id = auth.uid() and at > now() - interval '15 minutes') >= 8 then
    raise exception 'too many wrong codes, wait a few minutes';
  end if;
  select id into cid from public.crews where code = upper(btrim(coalesce(p_code, '')));
  if cid is null then insert into public.crew_fails (user_id) values (auth.uid()); return null; end if;
  if (select count(*) from public.crew_members where user_id = auth.uid()) >= 3 and not exists (select 1 from public.crew_members where crew_id = cid and user_id = auth.uid()) then
    raise exception 'you can be in 3 crews';
  end if;
  if (select count(*) from public.crew_members where crew_id = cid) >= (select max_members from public.crews where id = cid) and not exists (select 1 from public.crew_members where crew_id = cid and user_id = auth.uid()) then
    raise exception 'that crew is full';
  end if;
  insert into public.crew_members (crew_id, user_id, nick) values (cid, auth.uid(), btrim(p_nick))
    on conflict (crew_id, user_id) do update set nick = excluded.nick;
  return cid;
end $$;

-- The code is shown only to the owner.
create function public.my_crews() returns table (id uuid, name text, code text, is_owner boolean, members bigint, max_members int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query select c.id, c.name, case when c.owner_id = auth.uid() then c.code end, c.owner_id = auth.uid(),
      (select count(*) from public.crew_members m2 where m2.crew_id = c.id), c.max_members
    from public.crews c join public.crew_members m on m.crew_id = c.id and m.user_id = auth.uid() order by c.created_at;
end $$;

-- Nicknames and weekly numbers only. No user ids, no birth years.
create function public.crew_board(p_crew uuid, p_week date) returns table (nick text, vol_lb int, sessions int, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if not exists (select 1 from public.crew_members where crew_id = p_crew and user_id = auth.uid()) then raise exception 'not in this crew' using errcode = '42501'; end if;
  return query select m.nick, coalesce(w.vol_lb, 0), coalesce(w.sessions, 0), m.user_id = auth.uid()
    from public.crew_members m left join public.crew_weeks w on w.crew_id = m.crew_id and w.user_id = m.user_id and w.week = p_week
    where m.crew_id = p_crew and not public.is_suspended(m.user_id) order by coalesce(w.vol_lb, 0) desc, m.nick;
end $$;

create function public.post_crew_week(p_crew uuid, p_week date, p_vol int, p_sessions int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_week is null or extract(isodow from p_week) <> 1 or p_week > current_date + 1 or p_week < current_date - 14 then raise exception 'check the week'; end if;
  if not exists (select 1 from public.crew_members where crew_id = p_crew and user_id = auth.uid()) then raise exception 'not in this crew' using errcode = '42501'; end if;
  insert into public.crew_weeks (crew_id, user_id, week, vol_lb, sessions) values (p_crew, auth.uid(), p_week, p_vol, p_sessions)
    on conflict (crew_id, user_id, week) do update set vol_lb = excluded.vol_lb, sessions = excluded.sessions;
end $$;

create function public.leave_crew(p_crew uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authorized' using errcode = '42501'; end if;
  -- The owner hands over by deleting the crew. An owner cannot leave and strand it.
  if exists (select 1 from public.crews where id = p_crew and owner_id = auth.uid()) then raise exception 'owners delete the crew instead'; end if;
  delete from public.crew_members where crew_id = p_crew and user_id = auth.uid();
end $$;
create function public.remove_crew_member(p_crew uuid, p_nick text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authorized' using errcode = '42501'; end if;
  if not exists (select 1 from public.crews where id = p_crew and owner_id = auth.uid()) then raise exception 'not authorized' using errcode = '42501'; end if;
  delete from public.crew_members where crew_id = p_crew and nick = p_nick and user_id <> auth.uid();
end $$;
create function public.delete_crew(p_crew uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authorized' using errcode = '42501'; end if;
  delete from public.crews where id = p_crew and owner_id = auth.uid();
end $$;
-- Owner can mint a fresh code if the old one leaked.
create function public.new_crew_code(p_crew uuid) returns text language plpgsql security definer set search_path = '' as $$
declare c text; i int := 0;
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if not exists (select 1 from public.crews where id = p_crew and owner_id = auth.uid()) then raise exception 'not authorized' using errcode = '42501'; end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 8));
    exit when not exists (select 1 from public.crews where code = c);
    i := i + 1; if i > 20 then raise exception 'try again'; end if;
  end loop;
  update public.crews set code = c where id = p_crew;
  return c;
end $$;

-- Partner check-ins: stamp a day you trained (today or yesterday only), and read both partners' last 14 days.
create function public.post_crew_day(p_crew uuid, p_day date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_day is null or p_day > current_date + 1 or p_day < current_date - 1 then raise exception 'check the day'; end if;
  if not exists (select 1 from public.crew_members where crew_id = p_crew and user_id = auth.uid()) then raise exception 'not in this crew' using errcode = '42501'; end if;
  delete from public.crew_days where day < current_date - 60;
  insert into public.crew_days (crew_id, user_id, day) values (p_crew, auth.uid(), p_day) on conflict do nothing;
end $$;
create function public.crew_days_board(p_crew uuid) returns table (nick text, day date, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if not exists (select 1 from public.crew_members where crew_id = p_crew and user_id = auth.uid()) then raise exception 'not in this crew' using errcode = '42501'; end if;
  return query select m.nick, d.day, d.user_id = auth.uid() from public.crew_days d join public.crew_members m on m.crew_id = d.crew_id and m.user_id = d.user_id
    where d.crew_id = p_crew and d.day >= current_date - 13 order by d.day;
end $$;

revoke execute on function public.post_daily_score(int,text,date,text,int), public.hide_daily_score(), public.admin_reported_daily(), public.admin_review_daily(uuid,boolean),
  public.crew_adult(int), public.create_crew(text,text,int,boolean), public.join_crew(text,text,int), public.my_crews(), public.crew_board(uuid,date), public.post_crew_day(uuid,date), public.crew_days_board(uuid),
  public.post_crew_week(uuid,date,int,int), public.leave_crew(uuid), public.remove_crew_member(uuid,text), public.delete_crew(uuid), public.new_crew_code(uuid) from public, anon;
grant execute on function public.post_daily_score(int,text,date,text,int), public.admin_reported_daily(), public.admin_review_daily(uuid,boolean),
  public.create_crew(text,text,int,boolean), public.join_crew(text,text,int), public.my_crews(), public.crew_board(uuid,date), public.post_crew_day(uuid,date), public.crew_days_board(uuid),
  public.post_crew_week(uuid,date,int,int), public.leave_crew(uuid), public.remove_crew_member(uuid,text), public.delete_crew(uuid), public.new_crew_code(uuid) to authenticated;
