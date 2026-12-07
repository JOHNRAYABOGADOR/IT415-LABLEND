-- Run this script once in the Supabase SQL Editor.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'student'
    check (role in ('student', 'admin'))
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  category_id uuid not null references public.categories (id),
  status text not null default 'available'
    check (status in ('available', 'borrowed', 'maintenance'))
);

create table public.borrow_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  equipment_id uuid not null references public.equipment (id),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'returned', 'cancelled')),
  date_needed date,
  date_due date,
  date_returned date,
  remarks text,
  created_at timestamptz not null default now()
);

-- Create a student profile for every new Auth user; never accept a role from signup metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, new.raw_user_meta_data ->> 'full_name', 'student');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users who signed up before this script was run.
insert into public.profiles (id, full_name)
select id, raw_user_meta_data ->> 'full_name'
from auth.users
on conflict (id) do nothing;

-- Use a SECURITY DEFINER helper so admin checks work with profiles RLS enabled.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.equipment enable row level security;
alter table public.borrow_requests enable row level security;

-- Grants allow the authenticated role to reach the Data API; RLS below limits access.
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.equipment to authenticated;
grant select, insert, update on public.borrow_requests to authenticated;
grant execute on function public.is_admin() to authenticated;

-- Profiles: users can read their own profile; roles are managed outside client access.
create policy "Users read own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

-- Admins can read profile names for the request queue.
create policy "Admins read all profiles"
  on public.profiles for select to authenticated
  using ((select public.is_admin()));

-- Categories: any signed-in user can read categories.
create policy "Authenticated users read categories"
  on public.categories for select to authenticated
  using ((select auth.uid()) is not null);

-- Categories: only admins can add categories.
create policy "Admins insert categories"
  on public.categories for insert to authenticated
  with check ((select public.is_admin()));

-- Categories: only admins can edit categories.
create policy "Admins update categories"
  on public.categories for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Categories: only admins can remove categories.
create policy "Admins delete categories"
  on public.categories for delete to authenticated
  using ((select public.is_admin()));

-- Equipment: any signed-in user can read equipment.
create policy "Authenticated users read equipment"
  on public.equipment for select to authenticated
  using ((select auth.uid()) is not null);

-- Equipment: only admins can add equipment.
create policy "Admins insert equipment"
  on public.equipment for insert to authenticated
  with check ((select public.is_admin()));

-- Equipment: only admins can edit equipment.
create policy "Admins update equipment"
  on public.equipment for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Equipment: only admins can remove equipment.
create policy "Admins delete equipment"
  on public.equipment for delete to authenticated
  using ((select public.is_admin()));

-- Borrow requests: students can read only their own rows; admins can read every row.
create policy "Students and admins read borrow requests"
  on public.borrow_requests for select to authenticated
  using (
    student_id = (select auth.uid())
    or (select public.is_admin())
  );

-- Borrow requests: students can create requests only for themselves, initially pending.
create policy "Students insert own pending requests"
  on public.borrow_requests for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'pending'
    and date_due is not null
    and (date_needed is null or date_due >= date_needed)
    and exists (
      select 1
      from public.equipment
      where equipment.id = borrow_requests.equipment_id
        and equipment.status = 'available'
    )
  );

-- Borrow requests: students can edit their own pending requests or cancel them.
create policy "Students update own pending requests"
  on public.borrow_requests for update to authenticated
  using (
    student_id = (select auth.uid())
    and status = 'pending'
  )
  with check (
    student_id = (select auth.uid())
    and status in ('pending', 'cancelled')
    and (
      status = 'cancelled'
      or (
        date_due is not null
        and (date_needed is null or date_due >= date_needed)
      )
    )
  );

-- Borrow requests: admins can update any request, including its status.
create policy "Admins update all borrow requests"
  on public.borrow_requests for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Keep request and equipment status changes atomic and admin-only.
create or replace function public.admin_update_borrow_request(
  p_request_id uuid,
  p_action text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  request_row public.borrow_requests%rowtype;
begin
  if not (select public.is_admin()) then
    raise exception 'Admin access required';
  end if;

  if p_action is null or p_action not in ('approve', 'reject', 'return') then
    raise exception 'Invalid request action';
  end if;

  select *
    into request_row
    from public.borrow_requests
    where id = p_request_id
    for update;

  if not found then
    raise exception 'Borrow request not found';
  end if;

  if p_action = 'approve' then
    if request_row.status <> 'pending' then
      raise exception 'Only pending requests can be approved';
    end if;

    update public.equipment
      set status = 'borrowed'
      where id = request_row.equipment_id
        and status = 'available';

    if not found then
      raise exception 'Equipment is no longer available';
    end if;

    update public.borrow_requests
      set status = 'approved'
      where id = request_row.id;
  elsif p_action = 'reject' then
    if request_row.status <> 'pending' then
      raise exception 'Only pending requests can be rejected';
    end if;

    update public.borrow_requests
      set status = 'rejected'
      where id = request_row.id;
  else
    if request_row.status <> 'approved' then
      raise exception 'Only approved requests can be marked returned';
    end if;

    update public.equipment
      set status = 'available'
      where id = request_row.equipment_id
        and status = 'borrowed';

    if not found then
      raise exception 'Equipment is not currently marked borrowed';
    end if;

    update public.borrow_requests
      set status = 'returned',
          date_returned = current_date
      where id = request_row.id;
  end if;
end;
$$;

revoke all on function public.admin_update_borrow_request(uuid, text) from public;
revoke all on function public.admin_update_borrow_request(uuid, text) from anon;
grant execute on function public.admin_update_borrow_request(uuid, text) to authenticated;

-- Sample categories.
insert into public.categories (name)
values ('Computers'), ('Cables and Adapters'), ('Networking'), ('Presentation')
on conflict (name) do nothing;

-- Sample equipment; NOT EXISTS keeps these seed rows from duplicating on reruns.
insert into public.equipment (name, description, category_id, status)
select sample.name, sample.description, categories.id, 'available'
from (
  values
    ('Laptop', 'Laptop for coursework and lab use.', 'Computers'),
    ('HDMI cable', 'HDMI cable for connecting a display.', 'Cables and Adapters'),
    ('Wireless router', 'Router for networking practice.', 'Networking'),
    ('Projector', 'Projector for classroom presentations.', 'Presentation')
) as sample(name, description, category_name)
join public.categories on categories.name = sample.category_name
where not exists (
  select 1
  from public.equipment existing
  where existing.name = sample.name
    and existing.category_id = categories.id
);
