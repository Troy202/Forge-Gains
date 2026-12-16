-- Website sync: one saved copy per account. Run after schema.sql.
-- A signed-in user can only touch their own row. Suspended users are blocked, and anyone with
-- two-step sign-in turned on must have passed it (public.access_ok from schema.sql).
create table public.web_data (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  birth_year int not null check (birth_year between 1900 and 2100),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 1048576),
  updated_at timestamptz not null default now()
);

-- Same age rule as the app, enforced on the server.
create function public.check_web_age() returns trigger language plpgsql set search_path = '' as $$
begin
  if extract(year from now())::int - new.birth_year < 14 then raise exception 'account holder is too young'; end if;
  new.updated_at := now();
  return new;
end $$;
create trigger web_data_age before insert or update on public.web_data
  for each row execute function public.check_web_age();

alter table public.web_data enable row level security;
revoke all on public.web_data from anon, authenticated;
grant select, insert, update, delete on public.web_data to authenticated;
create policy own_row on public.web_data for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy gate on public.web_data as restrictive for all to authenticated using (public.access_ok()) with check (public.access_ok());
