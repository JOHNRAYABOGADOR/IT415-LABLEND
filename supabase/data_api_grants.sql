-- Run this once if existing tables are missing authenticated Data API grants.
-- RLS policies continue to limit which rows and actions users can access.

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.equipment to authenticated;
grant select, insert, update on public.borrow_requests to authenticated;
grant execute on function public.is_admin() to authenticated;
