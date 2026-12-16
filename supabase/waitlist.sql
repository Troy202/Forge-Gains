-- Website launch list. Visitors can add an email; nobody can read, change or delete through the website.
create table public.waitlist (
  email text primary key check (length(email) <= 254 and email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);
alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;
grant insert (email) on public.waitlist to anon, authenticated;
create policy join_only on public.waitlist for insert to anon, authenticated with check (true);
