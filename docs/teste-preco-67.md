# Teste de preço — Meu Din Din a R$ 67/ano

Este documento é o passo operacional para publicar o teste sem anunciar um
valor e cobrar outro. **Este PR não altera banco, checkout real nem produção.**

## De onde vem o preço

- Landing (`/`), demo (`/demo`), cadastro (`/cadastro`) e metadados leem
  `MEU_DIN_DIN_OFFER` em `src/lib/offer.ts` (R$ 67/ano neste PR).
- Paywall (`/paywall`) lista os planos **ativos** da tabela `plans` no
  Supabase; sem plano ativo, usa o fallback de `offer.ts`.
- Checkout cartão (`POST /api/create-checkout`) e Pix
  (`POST /api/create-pix`) cobram `plans.price` do plano ativo escolhido
  (ou do primeiro plano ativo por `sort_order`); sem plano ativo, usam o
  fallback de `offer.ts`. Plano inativo enviado por uma página antiga não é
  mais aceito pelo `planId`.
- Não há seed/migration versionada da tabela `plans` neste repositório
  (`supabase/migrations/` só tem categorias/preferências). Portanto o preço
  efetivo de produção continua sendo o registro atual em `plans` até o
  passo operacional abaixo. `DEFAULT_PLANS` em `src/types/plan.ts` é só
  fallback de exibição do admin quando a tabela está vazia/ilegível.

Conclusão: merge/deploy deste PR sozinho **não** basta se existir plano
ativo a R$ 37 em `plans` — a landing anunciaria R$ 67 e o paywall/checkout
cobrariam R$ 37. Siga a ordem abaixo.

## Ordem segura de publicação

Pré-condição: confirmar que há **um único plano anual ativo** (o da oferta).
Se houver outros planos ativos (ex.: mensal), decidir antes o que fazer com
eles; com outro plano ativo, o paywall/checkout não caem no fallback anual
e a virada abaixo não garante consistência.

1. Conferir os planos atuais (somente leitura), no SQL editor do Supabase
   ou em `/admin/plans`:

   ```sql
   select id, name, price, interval, is_active, sort_order
   from public.plans
   order by sort_order;
   ```

   Anotar o `id` exato do plano anual ativo. Não presumir o id.

2. **Desativar** esse plano anual (`/admin/plans` → desativar, ou SQL
   abaixo). A partir daqui, paywall e checkout usam o fallback do código
   ainda em produção (R$ 37), igual à landing atual. Nada muda para o
   visitante.

3. Com o plano **inativo**, alterar o preço dele para `67.00`
   (`/admin/plans` → editar → Preço `67.00` → salvar; a edição preserva
   `is_active = false`). Como ele está inativo, paywall/checkout continuam
   no fallback R$ 37 do código antigo — ninguém é cobrado a R$ 67 ainda.

   Equivalente em SQL (trocar `<id-confirmado>` pelo id do passo 1):

   ```sql
   update public.plans
   set is_active = false
   where id = '<id-confirmado>' and interval = 'year';

   update public.plans
   set price = 67.00
   where id = '<id-confirmado>' and interval = 'year' and is_active = false;
   ```

4. Fazer merge e deploy deste PR e aguardar o deploy de produção ficar
   pronto. Com o plano ainda inativo, landing/demo/cadastro anunciam
   R$ 67 e paywall/checkout caem no fallback R$ 67 de `offer.ts` — a
   virada de preço acontece neste deploy, de forma consistente.

5. **Reativar** o plano anual (`/admin/plans` → ativar, ou
   `update public.plans set is_active = true where id = '<id-confirmado>';`).
   Paywall e checkout passam a ler R$ 67 de `plans`, igual ao anunciado.

6. Verificar sem concluir compra (conta de teste própria, plano pendente):
   - `/`, `/demo` e `/cadastro` mostram R$ 67 por ano;
   - `/paywall` mostra R$ 67,00/ano no plano e nos botões Pix/cartão;
   - cartão: gerar o checkout e conferir R$ 67,00 na tela do Mercado Pago,
     sem pagar (voltar/fechar);
   - Pix (opcional, só com CPF próprio): gerar o QR Code e conferir o
     valor R$ 67,00 exibido, sem pagar; o QR expira sozinho. Gerar Pix/
     checkout cria apenas registro pendente no Mercado Pago, sem cobrança.

Observação: preferências de checkout e QR Codes Pix gerados **antes** da
virada podem ser pagos depois pelo valor antigo (R$ 37), pois o valor fica
gravado na cobrança já criada. Isso honra o preço exibido na geração; só
cobranças novas devem sair a R$ 67.

## Usuários atuais e renovações

- Não há cobrança recorrente automática no código: o pagamento ativa o
  usuário por 1 ano (`plan_status`, `activated_at`, `expires_at` em
  `users`) e nenhum valor pago fica gravado por usuário.
- Quem já pagou R$ 37 mantém o acesso pelo período já ativado; nada é
  cobrado de novo automaticamente e não há grandfathering implementado.
- Numa recompra/renovação manual futura pelo paywall, o valor será o preço
  vigente em `plans` na época (R$ 67 durante o teste).
- O perfil não exibe mais preço fixo, para não afirmar que um usuário
  antigo pagou o valor novo (nem o contrário). As estimativas de receita
  do admin usam o preço atual do plano, não o histórico de cada venda.

## Rollback

Inverter na mesma lógica: desativar o plano anual, voltar o preço em
`plans` para `37.00` com ele inativo, fazer deploy do código anterior
(fallback/oferta R$ 37) e só então reativar o plano. Não reativar plano
com preço diferente do código em produção.
