-- Run after admin@gmail.com has registered in LabLend and confirmed the account.
-- This promotes only that account; it does not create or set an Auth password.
do $$
declare
  admin_user_id uuid;
begin
  select id
    into admin_user_id
    from auth.users
    where lower(email) = lower('admin@gmail.com');

  if admin_user_id is null then
    raise exception 'No Supabase Auth user found for admin@gmail.com. Sign up first.';
  end if;

  insert into public.profiles (id, full_name, role)
    values (admin_user_id, 'Lab Admin', 'admin')
    on conflict (id) do update
      set role = 'admin';
end;
$$;
