-- Run this once if the earlier Supabase schema was already applied.

drop policy if exists "Admins read all profiles" on public.profiles;

create policy "Admins read all profiles"
  on public.profiles for select to authenticated
  using ((select public.is_admin()));

-- Update each request and its equipment in one transaction.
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
