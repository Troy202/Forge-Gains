-- Daily limit on photo readings, so one account cannot run up the bill. Run after schema.sql.
create table public.photo_uses (
  user_id uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  uses int not null default 0,
  primary key (user_id, day)
);
-- Nobody reads or writes this table directly; only the function below does.
alter table public.photo_uses enable row level security;
revoke all on public.photo_uses from anon, authenticated;

-- Takes one credit for the signed-in user. False once today's 20 are gone.
create function public.use_photo_credit() returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null or not public.access_ok() then return false; end if;
  insert into public.photo_uses as u (user_id, uses) values (auth.uid(), 1)
    on conflict (user_id, day) do update set uses = u.uses + 1 where u.uses < 20
    returning uses into n;
  return n is not null;
end $$;
revoke execute on function public.use_photo_credit() from public, anon;
grant execute on function public.use_photo_credit() to authenticated;
