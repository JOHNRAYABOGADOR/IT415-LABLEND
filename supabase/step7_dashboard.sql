-- Run this once in Supabase to add expected return dates to existing requests.

alter table public.borrow_requests
  add column if not exists date_due date;

drop policy if exists "Students insert own pending requests"
  on public.borrow_requests;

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

drop policy if exists "Students update own pending requests"
  on public.borrow_requests;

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
