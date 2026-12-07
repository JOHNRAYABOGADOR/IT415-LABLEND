-- Run this once if the Step 2 schema was already applied to Supabase.

drop policy if exists "Students insert own pending requests"
  on public.borrow_requests;

create policy "Students insert own pending requests"
  on public.borrow_requests for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'pending'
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
  );
