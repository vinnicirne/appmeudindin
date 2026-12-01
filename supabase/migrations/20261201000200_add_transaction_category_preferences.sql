begin;

create table public.transaction_category_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  hidden_category_ids text[] not null default '{}'
);

alter table public.transaction_category_preferences enable row level security;
revoke all on public.transaction_category_preferences from public, anon, authenticated;
grant select, insert, update on public.transaction_category_preferences to authenticated;

create policy transaction_category_preferences_own
  on public.transaction_category_preferences
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

commit;
