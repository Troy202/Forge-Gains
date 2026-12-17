-- Public workout plans. Run after schema.sql. Anyone can read plans that are not hidden;
-- signed-in members can post, delete their own, and report. Admin actions need the 2FA-gated admin role.
create table public.shared_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  birth_year int not null check (birth_year between 1900 and 2100),
  author text not null check (char_length(btrim(author)) between 2 and 24),
  title text not null check (char_length(btrim(title)) between 3 and 60),
  about text not null default '' check (char_length(about) <= 500),
  plan jsonb not null check (jsonb_typeof(plan) = 'object' and jsonb_typeof(plan->'days') = 'array'
    and jsonb_array_length(plan->'days') between 1 and 14 and pg_column_size(plan) < 20000),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  -- No links, email addresses or phone numbers in anything public.
  constraint no_contacts check (concat_ws(' ', author, title, about) !~* '(https?://|www\.|[^\s]+@[^\s]+\.[a-z]{2,}|[0-9][0-9 ().-]{8,}[0-9])')
);
create table public.plan_reports (
  plan_id uuid not null references public.shared_plans on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);

create function public.check_shared_plan() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if extract(year from now())::int - new.birth_year < 14 then raise exception 'account holder is too young'; end if;
  if (select count(*) from public.shared_plans p where p.user_id = new.user_id) >= 10 then
    raise exception 'ten plans at most'; end if;
  new.hidden := false; new.created_at := now();
  return new;
end $$;
create trigger shared_plan_rules before insert on public.shared_plans for each row execute function public.check_shared_plan();

-- Three different members reporting a plan takes it down until an admin looks.
create function public.hide_reported() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.shared_plans set hidden = true
    where id = new.plan_id and (select count(*) from public.plan_reports r where r.plan_id = new.plan_id) >= 3;
  return new;
end $$;
create trigger reports_hide after insert on public.plan_reports for each row execute function public.hide_reported();

alter table public.shared_plans enable row level security;
alter table public.plan_reports enable row level security;
revoke all on public.shared_plans, public.plan_reports from anon, authenticated;
-- Readers never see who owns a plan or their birth year.
grant select (id, author, title, about, plan, created_at) on public.shared_plans to anon, authenticated;
grant insert (birth_year, author, title, about, plan) on public.shared_plans to authenticated;
grant delete on public.shared_plans to authenticated;
grant insert (plan_id) on public.plan_reports to authenticated;

create policy read_visible on public.shared_plans for select to anon, authenticated using (not hidden and not public.is_suspended(user_id));
create policy post_own on public.shared_plans for insert to authenticated with check (user_id = auth.uid());
create policy delete_own on public.shared_plans for delete to authenticated using (user_id = auth.uid());
create policy gate_insert on public.shared_plans as restrictive for insert to authenticated with check (public.access_ok());
create policy gate_delete on public.shared_plans as restrictive for delete to authenticated using (public.access_ok());
create policy report_own on public.plan_reports for insert to authenticated
  with check (user_id = auth.uid() and public.access_ok());

create function public.my_shared_plans() returns setof uuid language sql stable security definer set search_path = '' as $$
  select id from public.shared_plans where user_id = auth.uid()
$$;
create function public.admin_reported_plans() returns table (id uuid, author text, title text, about text, hidden boolean, reports bigint)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  return query select p.id, p.author, p.title, p.about, p.hidden, count(r.user_id)
    from public.shared_plans p join public.plan_reports r on r.plan_id = p.id group by p.id;
end $$;
-- keep = true puts the plan back and clears its reports; false removes it for good.
create function public.admin_review_plan(target uuid, keep boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if keep then
    delete from public.plan_reports where plan_id = target;
    update public.shared_plans set hidden = false where id = target;
  else
    delete from public.shared_plans where id = target;
  end if;
end $$;
revoke execute on function public.my_shared_plans(), public.admin_reported_plans(), public.admin_review_plan(uuid, boolean),
  public.check_shared_plan(), public.hide_reported() from public, anon;
grant execute on function public.my_shared_plans(), public.admin_reported_plans(), public.admin_review_plan(uuid, boolean) to authenticated;
