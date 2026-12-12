-- Safe user deletion.
-- Payment and membership records are copied to deleted_user_archive first,
-- then all of the user's data is removed in one transaction.

create table if not exists public.deleted_user_archive (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  email text,
  profile jsonb,
  payments jsonb not null default '[]'::jsonb,
  memberships jsonb not null default '[]'::jsonb,
  deleted_by uuid,
  deleted_at timestamptz not null default now()
);

alter table public.deleted_user_archive enable row level security;

drop policy if exists "deleted_user_archive_admin_select" on public.deleted_user_archive;
create policy "deleted_user_archive_admin_select" on public.deleted_user_archive
  for select to authenticated
  using (exists (select 1 from public.admin_users a where a.id = auth.uid()));

create or replace function public.delete_user_data(
  target uuid,
  actor uuid,
  target_email text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.deleted_user_archive
    (user_id, email, profile, payments, memberships, deleted_by)
  select
    target,
    target_email,
    (select to_jsonb(p) from public.profiles p where p.id = target),
    coalesce((select jsonb_agg(to_jsonb(pay)) from public.payments pay where pay.user_id = target), '[]'::jsonb),
    coalesce((select jsonb_agg(to_jsonb(m)) from public.user_memberships m where m.user_id = target), '[]'::jsonb),
    actor;

  delete from public.notifications where user_id = target;
  delete from public.class_bookings where user_id = target;
  delete from public.trainer_sessions where user_id = target;
  delete from public.user_memberships where user_id = target;
  delete from public.payments where user_id = target;
  delete from public.profiles where id = target;
end;
$$;

revoke all on function public.delete_user_data(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.delete_user_data(uuid, uuid, text) to service_role;
