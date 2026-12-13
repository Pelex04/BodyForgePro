-- One round trip for the admin dashboard numbers, instead of downloading
-- every row of several tables. Only admins can call it.

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.admin_users a where a.id = auth.uid()) then
    raise exception 'not authorized';
  end if;

  return jsonb_build_object(
    'total_users', (select count(*) from public.profiles where coalesce(deleted, false) = false),
    'active_members', (select count(*) from public.user_memberships where status = 'active'),
    'total_bookings',
      (select count(*) from public.class_bookings) +
      (select count(*) from public.trainer_sessions),
    'total_revenue',
      coalesce((select sum(amount) from public.payments where status = 'completed'), 0),
    'pending_inquiries', (select count(*) from public.contact_inquiries where status = 'new'),
    'total_trainers', (select count(*) from public.trainers),
    'total_classes', (select count(*) from public.classes)
  );
end;
$$;

revoke all on function public.admin_dashboard_stats() from public, anon;
grant execute on function public.admin_dashboard_stats() to authenticated;
