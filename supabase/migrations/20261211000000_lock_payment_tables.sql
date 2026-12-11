-- Payments and memberships may only be written by the server (service role,
-- used by the start-payment, check-payment and paychangu-webhook functions).
--
-- Apply this AFTER the three functions are deployed and the new client is
-- live. Before that, the old browser flow still needs write access.
--
-- Members keep read access to their own rows. Admins (rows in admin_users)
-- keep full access so the admin dashboard keeps working.

alter table public.payments enable row level security;
alter table public.user_memberships enable row level security;

-- Remove every existing write policy (and catch-all policies) on both tables.
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('payments', 'user_memberships')
      and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Members can read their own rows.
drop policy if exists "payments_select_own" on public.payments;
create policy "payments_select_own" on public.payments
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "user_memberships_select_own" on public.user_memberships;
create policy "user_memberships_select_own" on public.user_memberships
  for select to authenticated
  using (user_id = auth.uid());

-- Admins can do everything.
drop policy if exists "payments_admin_all" on public.payments;
create policy "payments_admin_all" on public.payments
  for all to authenticated
  using (exists (select 1 from public.admin_users a where a.id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.id = auth.uid()));

drop policy if exists "user_memberships_admin_all" on public.user_memberships;
create policy "user_memberships_admin_all" on public.user_memberships
  for all to authenticated
  using (exists (select 1 from public.admin_users a where a.id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.id = auth.uid()));
