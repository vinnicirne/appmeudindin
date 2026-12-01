begin;

alter table public.categories
  add column user_id uuid references auth.users (id) on delete cascade;

drop index public.categories_parent_label_key;

create unique index categories_global_parent_label_key
  on public.categories (parent_id, lower(btrim(label)))
  where user_id is null and parent_id is not null;

create unique index categories_personal_root_label_key
  on public.categories (user_id, lower(btrim(label)))
  where user_id is not null and parent_id is null;

create unique index categories_personal_parent_label_key
  on public.categories (user_id, parent_id, lower(btrim(label)))
  where user_id is not null and parent_id is not null;

create index categories_user_id_idx on public.categories (user_id)
  where user_id is not null;
create index categories_parent_id_idx on public.categories (parent_id)
  where parent_id is not null;

alter table public.categories enable row level security;
grant select on public.categories to authenticated;

create policy categories_read_visible
  on public.categories for select to authenticated
  using (user_id is null or user_id = (select auth.uid()));

-- As restrições também se aplicam caso já existam políticas permissivas.
create policy categories_limit_reads
  on public.categories as restrictive for select to anon, authenticated
  using (user_id is null or user_id = (select auth.uid()));

create policy categories_limit_insert
  on public.categories as restrictive for insert to anon, authenticated
  with check (user_id is null);

create policy categories_limit_update
  on public.categories as restrictive for update to anon, authenticated
  using (user_id is null) with check (user_id is null);

create policy categories_limit_delete
  on public.categories as restrictive for delete to anon, authenticated
  using (user_id is null);

create function public.check_category_parent_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.user_id is distinct from old.user_id then
    raise exception 'O proprietário da categoria não pode ser alterado.' using errcode = '23514';
  end if;

  if new.parent_id is not null and not exists (
    select 1 from public.categories as parent
    where parent.id = new.parent_id
      and parent.parent_id is null
      and (parent.user_id is null or parent.user_id = new.user_id)
  ) then
    raise exception 'Selecione uma categoria principal disponível.' using errcode = '23503';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_category_parent_owner() from public, anon, authenticated;

create trigger categories_check_parent_owner
  before insert or update of parent_id, user_id on public.categories
  for each row execute function public.check_category_parent_owner();

create function public.check_personal_category_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.category_id is not distinct from old.category_id
      and new.user_id is not distinct from old.user_id then
    return new;
  end if;

  if exists (
    select 1 from public.categories as category
    where category.id = new.category_id
      and category.user_id is not null
      and category.user_id::text is distinct from new.user_id::text
  ) then
    raise exception 'Escolha uma categoria disponível na sua conta.' using errcode = '23503';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_personal_category_reference() from public, anon, authenticated;

create trigger transactions_check_personal_category
  before insert or update of category_id, user_id on public.transactions
  for each row execute function public.check_personal_category_reference();

create trigger budgets_check_personal_category
  before insert or update of category_id, user_id on public.budgets
  for each row execute function public.check_personal_category_reference();

commit;
