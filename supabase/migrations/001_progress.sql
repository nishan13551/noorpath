create table public.user_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 progress jsonb not null check (jsonb_typeof(progress)='object'),
 updated_at timestamptz not null default now()
);
alter table public.user_progress enable row level security;
revoke all on public.user_progress from anon;
grant select,insert,update,delete on public.user_progress to authenticated;
create policy "Own learning history" on public.user_progress for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
