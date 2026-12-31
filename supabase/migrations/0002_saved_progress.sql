-- A player's progress, saved to their account. One row each, readable and writable only by them.
create table if not exists saved_progress (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null check (pg_column_size(data) < 1000000),
  updated_at timestamptz not null default now()
);
alter table saved_progress enable row level security;
drop policy if exists saved_progress_own on saved_progress;
create policy saved_progress_own on saved_progress for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on saved_progress from anon;
grant select, insert, update, delete on saved_progress to authenticated;

-- Players can delete their own account from inside the app (Apple requires it).
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  -- The classroom tables (0001) are optional. Classes and class progress go with the player.
  if to_regclass('public.app_user') is not null then
    execute 'delete from public.assignment where created_by in (select id from public.app_user where auth_id = $1)' using auth.uid();
    execute 'delete from public.app_user where auth_id = $1' using auth.uid();
  end if;
  delete from auth.users where id = auth.uid();           -- saved_progress goes with it
end;
$$;
revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;
