-- Chessora — database setup. Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to run again: everything is "if not exists" / "or replace".

-- One row per site account. Created automatically when someone signs up.
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  display_name        text check (char_length(display_name) <= 40),
  chesscom_username   text check (chesscom_username ~ '^[A-Za-z0-9_-]{3,25}$'),
  chesscom_verified   boolean not null default false,   -- set only by the verify-chesscom edge function
  verify_code         text,                             -- the code to put in the chess.com profile's Location field
  lichess_username    text check (lichess_username ~ '^[A-Za-z0-9_-]{2,30}$'),
  stats               jsonb,                            -- last computed "what your games say", cached
  stats_at            timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- For a database set up before Lichess linking existed.
alter table public.profiles add column if not exists lichess_username text check (lichess_username ~ '^[A-Za-z0-9_-]{2,30}$');

-- A chess.com account can be verified by one site account only.
create unique index if not exists profiles_verified_chesscom
  on public.profiles (lower(chesscom_username)) where chesscom_verified;

-- Row level security: you can read and change your own row and nobody else's.
alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Users may change these columns only; chesscom_verified and verify_code are written by the server.
revoke update on public.profiles from authenticated, anon;
grant select on public.profiles to authenticated;
grant select, update on public.profiles to service_role;   -- for the verify-chesscom function
grant update (display_name, chesscom_username, lichess_username, stats, stats_at, updated_at) on public.profiles to authenticated;

-- Changing the linked username drops the verification.
create or replace function public.profiles_before_update() returns trigger
language plpgsql as $$
begin
  if new.chesscom_username is distinct from old.chesscom_username then
    new.chesscom_verified := false;
    new.verify_code := 'chessora-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    new.stats := null;
    new.stats_at := null;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_before_update on public.profiles;
create trigger profiles_before_update before update on public.profiles
  for each row execute function public.profiles_before_update();

-- Create the profile row when a user signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, verify_code)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)), 40),
          'chessora-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Training progress (the site's localStorage), so it follows you between devices.
create table if not exists public.progress (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
alter table public.progress enable row level security;
drop policy if exists "own progress" on public.progress;
create policy "own progress" on public.progress for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.progress to authenticated;

-- "Delete my account" on the Profile page. Removes the caller's own login; the profile and progress rows go with it (on delete cascade).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Log in first.'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
