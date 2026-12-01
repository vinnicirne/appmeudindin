begin;

alter table public.categories
  add column parent_id text,
  add column is_root_category boolean generated always as (parent_id is null) stored,
  add column parent_must_be_root boolean generated always as (true) stored,
  add constraint categories_id_root_key unique (id, is_root_category);

-- Referenciar apenas categorias principais impede ciclos e mais de dois níveis.
alter table public.categories
  add constraint categories_root_parent_fkey
  foreign key (parent_id, parent_must_be_root)
  references public.categories (id, is_root_category);

create unique index categories_parent_label_key on public.categories (parent_id, lower(btrim(label)))
  where parent_id is not null;

commit;
