create table public.account_deletion_requests (
 user_id uuid primary key references auth.users on delete cascade,
 requested_at timestamptz not null default now()
);
alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from public, anon, authenticated;
grant insert (user_id) on public.account_deletion_requests to authenticated;
create policy request_own_deletion on public.account_deletion_requests for insert
 to authenticated with check (user_id = auth.uid());
