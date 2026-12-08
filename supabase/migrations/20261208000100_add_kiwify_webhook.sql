begin;

-- Auditoria e idempotência dos webhooks da Kiwify.
-- Não guarda payload cru nem e-mail em claro: só hash do payload e do e-mail.
create table public.kiwify_webhook_events (
  id uuid primary key default gen_random_uuid(),
  order_id text not null,
  event_type text not null,
  order_status text not null,
  product_id text not null,
  amount_cents integer not null check (amount_cents >= 0),
  currency text,
  customer_email_hash text not null,
  payload_hash text not null,
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'processing'
    check (status in ('processing', 'processed', 'failed')),
  attempts integer not null default 1 check (attempts >= 1),
  error_code text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (order_id, event_type)
);

create index kiwify_webhook_events_user_idx
  on public.kiwify_webhook_events (user_id)
  where user_id is not null;

-- Um grant por pedido: é a fonte para ativar 12 meses e para revogar só o
-- acesso daquele pedido em reembolso/chargeback, sem apagar dados do usuário.
create table public.kiwify_access_grants (
  order_id text primary key,
  product_id text not null,
  user_id uuid references auth.users (id) on delete set null,
  customer_email_hash text not null,
  status text not null check (status in ('active', 'revoked')),
  access_until timestamptz,
  provisioned_user boolean not null default false,
  password_email_sent_at timestamptz,
  revoked_event_type text,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index kiwify_access_grants_user_idx
  on public.kiwify_access_grants (user_id, status)
  where user_id is not null;

alter table public.kiwify_webhook_events enable row level security;
alter table public.kiwify_access_grants enable row level security;

revoke all on public.kiwify_webhook_events from public, anon, authenticated;
revoke all on public.kiwify_access_grants from public, anon, authenticated;

comment on table public.kiwify_webhook_events is
  'Auditoria/idempotência de webhooks Kiwify; acesso apenas via service role.';
comment on table public.kiwify_access_grants is
  'Acesso de 12 meses por pedido Kiwify; acesso apenas via service role.';

commit;
