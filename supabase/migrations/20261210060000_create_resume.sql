-- Resume source of truth: one basics row, three versions, and ordered items.
-- Everything is owner-only. The public resume page never reads these tables
-- directly: it calls get_public_resume(), a security definer function that
-- returns only what a version shows (no private notes, no version codes, no
-- hidden items), so signed-out clients get nothing from the tables themselves.

create table public.resume_basics (
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 200),
  public_updated_on date not null default current_date,
  created_at timestamptz not null default now(),
  primary key (owner_id)
);

create table public.resume_versions (
  id uuid not null default gen_random_uuid() primary key,
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  -- Slot 1 is the bare /resume and has no code; slots 2 and 3 are opened with
  -- ?v=<code>. The code is random, at least 6 characters, and never updated.
  code text unique check (code is null or char_length(code) >= 6),
  name text not null check (char_length(name) between 1 and 50),
  role text not null check (char_length(role) between 1 and 200),
  summary text not null default '' check (char_length(summary) <= 1000),
  hidden_item_ids uuid[] not null default '{}',
  unique (owner_id, slot),
  check ((slot = 1) = (code is null))
);

create table public.resume_items (
  id uuid not null default gen_random_uuid() primary key,
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  section text not null check (section in ('links', 'experience', 'projects', 'skills', 'education', 'certifications')),
  position integer not null,
  -- Public fields of the item (what /resume may show).
  data jsonb not null,
  -- Private notes (role / result / detail) for experience and projects only.
  private jsonb,
  created_at timestamptz not null default now()
);

create index resume_items_owner_section_position_idx
  on public.resume_items (owner_id, section, position);

revoke all on public.resume_basics, public.resume_versions, public.resume_items from anon, authenticated;

grant select, insert on public.resume_basics to authenticated;
grant update (name, email, public_updated_on) on public.resume_basics to authenticated;
grant select, insert on public.resume_versions to authenticated;
-- code and slot are deliberately not updatable.
grant update (name, role, summary, hidden_item_ids) on public.resume_versions to authenticated;
grant select, insert, update, delete on public.resume_items to authenticated;
grant select, insert, update, delete on public.resume_basics, public.resume_versions, public.resume_items to service_role;

alter table public.resume_basics enable row level security;
alter table public.resume_versions enable row level security;
alter table public.resume_items enable row level security;

create policy "Owner reads resume basics" on public.resume_basics for select to authenticated
  using ( (select auth.uid()) = owner_id );
create policy "Owner inserts resume basics" on public.resume_basics for insert to authenticated
  with check ( (select auth.uid()) = owner_id );
create policy "Owner updates resume basics" on public.resume_basics for update to authenticated
  using ( (select auth.uid()) = owner_id ) with check ( (select auth.uid()) = owner_id );

create policy "Owner reads resume versions" on public.resume_versions for select to authenticated
  using ( (select auth.uid()) = owner_id );
create policy "Owner inserts resume versions" on public.resume_versions for insert to authenticated
  with check ( (select auth.uid()) = owner_id );
create policy "Owner updates resume versions" on public.resume_versions for update to authenticated
  using ( (select auth.uid()) = owner_id ) with check ( (select auth.uid()) = owner_id );

create policy "Owner reads resume items" on public.resume_items for select to authenticated
  using ( (select auth.uid()) = owner_id );
create policy "Owner inserts resume items" on public.resume_items for insert to authenticated
  with check ( (select auth.uid()) = owner_id );
create policy "Owner updates resume items" on public.resume_items for update to authenticated
  using ( (select auth.uid()) = owner_id ) with check ( (select auth.uid()) = owner_id );
create policy "Owner deletes resume items" on public.resume_items for delete to authenticated
  using ( (select auth.uid()) = owner_id );

-- Swap the positions of two items of the caller in one statement, so a failure
-- cannot leave both with the same position. security invoker: RLS still applies.
create function public.swap_resume_item_positions(a uuid, b uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.resume_items i
  set position = case i.id when a then o.position else p.position end
  from public.resume_items p, public.resume_items o
  where i.id in (a, b) and p.id = a and o.id = b
    and p.section = o.section;
$$;

revoke execute on function public.swap_resume_item_positions(uuid, uuid) from public, anon;
grant execute on function public.swap_resume_item_positions(uuid, uuid) to authenticated;

-- The public resume. The owner is the oldest resume_basics row (this app has
-- one user). An unknown or missing code falls back to version 1.
create function public.get_public_resume(p_code text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  basics public.resume_basics;
  ver public.resume_versions;
begin
  select * into basics from public.resume_basics order by created_at, owner_id limit 1;
  if not found then
    return null;
  end if;

  select * into ver from public.resume_versions
  where owner_id = basics.owner_id and p_code is not null and code = p_code;
  if not found then
    select * into ver from public.resume_versions
    where owner_id = basics.owner_id and slot = 1;
  end if;
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'name', basics.name,
    'email', basics.email,
    'role', ver.role,
    'summary', ver.summary,
    'updated_on', basics.public_updated_on,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('section', i.section, 'data', i.data)
                       order by i.section, i.position, i.created_at)
      from public.resume_items i
      where i.owner_id = basics.owner_id and not (i.id = any (ver.hidden_item_ids))
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.get_public_resume(text) from public;
grant execute on function public.get_public_resume(text) to anon, authenticated;
