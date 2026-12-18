-- Lowers the PR board minimum age from 19 to 14 on a database that already ran pr_board.sql.
-- Run once in the Supabase SQL editor. Safe to run again.
create or replace function public.post_board_entry(p_birth_year int, p_author text, p_lift text, p_score numeric, p_reps int, p_division text, p_date date)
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
