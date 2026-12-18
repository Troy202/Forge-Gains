-- Public PR board. Run after schema.sql. Members 14 and up, self-reported, one entry per member per event.
create table public.board_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  birth_year int not null check (birth_year between 1900 and 2100),
  author text not null check (char_length(btrim(author)) between 2 and 24),
  lift text not null,
  -- Pounds for weight lifts, reps for bodyweight moves, seconds for running.
  score numeric(8,1) not null,
  reps int not null check (reps between 1 and 30),
  division text not null default 'open' check (division in ('open','men','women')),
  lifted_on date not null,
  cheers int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, lift),
  constraint no_contacts check (author !~* '(https?://|www\.|[^\s]+@[^\s]+\.[a-z]{2,}|[0-9][0-9 ().-]{8,}[0-9])'),
  -- Outside these ranges, it is a typo or a joke. An unknown event is refused.
  constraint believable check (case lift
    when 'squat' then score between 45 and 1100
    when 'bench' then score between 45 and 800
    when 'deadlift' then score between 45 and 1100
    when 'ohp' then score between 45 and 500
    when 'row' then score between 45 and 600
    when 'front' then score between 45 and 900
    when 'incline' then score between 45 and 700
    when 'clean' then score between 45 and 600
    when 'cleanjerk' then score between 45 and 600
    when 'snatch' then score between 45 and 500
    when 'legpress' then score between 45 and 2000
    when 'hack' then score between 45 and 1200
    when 'hipthrust' then score between 45 and 1200
    when 'rdl' then score between 45 and 900
    when 'trapbar' then score between 45 and 1100
    when 'pushpress' then score between 45 and 600
    when 'dbbench' then score between 5 and 250
    when 'curl' then score between 10 and 350
    when 'pulldown' then score between 10 and 500
    when 'pullups' then score between 1 and 100
    when 'chinups' then score between 1 and 100
    when 'pushups' then score between 1 and 300
    when 'dips' then score between 1 and 150
    when 'mile' then score between 222 and 3600
    when '5k' then score between 750 and 10800
    when '10k' then score between 1560 and 21600
    when 'half' then score between 3390 and 36000
    else false end)
);
create table public.board_cheers (
  entry_id uuid not null references public.board_entries on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (entry_id, user_id)
);
create table public.board_reports (
  entry_id uuid not null references public.board_entries on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (entry_id, user_id)
);

alter table public.board_entries enable row level security;
alter table public.board_cheers enable row level security;
alter table public.board_reports enable row level security;
revoke all on public.board_entries, public.board_cheers, public.board_reports from anon, authenticated;
-- Readers never see who owns an entry or their birth year. Posting goes through post_board_entry only.
grant select (id, author, lift, score, reps, division, lifted_on, cheers) on public.board_entries to anon, authenticated;
grant delete on public.board_entries to authenticated;
grant insert (entry_id) on public.board_cheers, public.board_reports to authenticated;
create policy read_visible on public.board_entries for select to anon, authenticated using (not hidden and not public.is_suspended(user_id));
-- A hidden entry cannot be deleted and posted again to clear its reports.
create policy delete_own on public.board_entries for delete to authenticated using (user_id = auth.uid() and not hidden and public.access_ok());
create policy cheer_own on public.board_cheers for insert to authenticated with check (user_id = auth.uid() and public.access_ok());
create policy report_own on public.board_reports for insert to authenticated with check (user_id = auth.uid() and public.access_ok());

-- Adds or replaces your entry for one lift. A hidden entry stays hidden, and reports stay on it.
create function public.post_board_entry(p_birth_year int, p_author text, p_lift text, p_score numeric, p_reps int, p_division text, p_date date)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.access_ok() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_birth_year is null or extract(year from now())::int - p_birth_year < 14 then raise exception 'the board needs an account holder 14 or older'; end if;
  if p_date is null or p_date > current_date + 1 or p_date < date '1950-01-01' then raise exception 'check the date'; end if;
  insert into public.board_entries as e (user_id, birth_year, author, lift, score, reps, division, lifted_on)
    values (auth.uid(), p_birth_year, p_author, p_lift, p_score, p_reps, p_division, p_date)
  on conflict (user_id, lift) do update set birth_year = excluded.birth_year, author = excluded.author, score = excluded.score,
    reps = excluded.reps, division = excluded.division, lifted_on = excluded.lifted_on, updated_at = now(),
    cheers = case when excluded.score = e.score and excluded.reps = e.reps then e.cheers else 0 end;
  -- A new result earns new cheers.
  delete from public.board_cheers c using public.board_entries b
    where c.entry_id = b.id and b.user_id = auth.uid() and b.lift = p_lift and b.cheers = 0;
end $$;
create function public.count_cheer() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.board_entries set cheers = cheers + 1 where id = new.entry_id;
  return new;
end $$;
create trigger cheers_count after insert on public.board_cheers for each row execute function public.count_cheer();
-- Three different members reporting an entry takes it down until an admin looks.
create function public.hide_board_entry() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.board_entries set hidden = true
    where id = new.entry_id and (select count(*) from public.board_reports r where r.entry_id = new.entry_id) >= 3;
  return new;
end $$;
create trigger board_reports_hide after insert on public.board_reports for each row execute function public.hide_board_entry();

create function public.my_board_entries() returns setof uuid language sql stable security definer set search_path = '' as $$
  select id from public.board_entries where user_id = auth.uid()
$$;
create function public.admin_reported_entries() returns table (id uuid, author text, lift text, score numeric, reps int, hidden boolean, reports bigint)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query select e.id, e.author, e.lift, e.score, e.reps, e.hidden, count(r.user_id)
    from public.board_entries e join public.board_reports r on r.entry_id = e.id group by e.id;
end $$;
create function public.admin_review_entry(target uuid, keep boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if keep then
    delete from public.board_reports where entry_id = target;
    update public.board_entries set hidden = false where id = target;
  else
    delete from public.board_entries where id = target;
  end if;
end $$;
revoke execute on function public.post_board_entry(int,text,text,numeric,int,text,date), public.my_board_entries(), public.admin_reported_entries(),
  public.admin_review_entry(uuid, boolean), public.count_cheer(), public.hide_board_entry() from public, anon;
grant execute on function public.post_board_entry(int,text,text,numeric,int,text,date), public.my_board_entries(), public.admin_reported_entries(),
  public.admin_review_entry(uuid, boolean) to authenticated;
