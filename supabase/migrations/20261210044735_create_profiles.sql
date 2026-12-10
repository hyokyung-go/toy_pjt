-- Profiles for Supabase Auth users, following the official user-management
-- pattern: one row per auth user, created by a trigger, removed with the user,
-- and visible only to its owner.

create table public.profiles (
  id uuid not null references auth.users on delete cascade,
  email text not null,
  display_name text check (char_length(display_name) <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (id)
);

comment on column public.profiles.email is
  'Copied from auth.users once at sign-up; not kept in sync.';

-- Least privilege: signed-out visitors get nothing, the owner can read the row
-- and change only the display name. No insert/delete for clients: the trigger
-- creates rows and the auth.users cascade removes them.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
on public.profiles for select
to authenticated
using ( (select auth.uid()) = id );

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using ( (select auth.uid()) = id )
with check ( (select auth.uid()) = id );

-- Keep updated_at moving in the database on every update, and created_at fixed.
create function public.set_profiles_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  return new;
end;
$$;

revoke execute on function public.set_profiles_updated_at() from public, anon, authenticated;

create trigger on_profiles_updated
  before update on public.profiles
  for each row execute procedure public.set_profiles_updated_at();

-- Insert a profile for every new auth user. security definer is required so the
-- trigger can write past RLS (there is no client insert policy).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ts timestamptz := now();
begin
  insert into public.profiles (id, email, created_at, updated_at)
  values (new.id, new.email, ts, ts);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
