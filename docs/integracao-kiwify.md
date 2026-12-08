# Integração Kiwify → Meu Din Din

Este PR prepara a integração **sem ativar webhook, sem publicar checkout e
sem alterar banco de produção**. O produto Kiwify “Meu Din Din” foi criado a
R$ 67, pagamento único à vista, com checkout e página de vendas desativados.

- Produto: `8737f450-f315-11f1-98f6-db4f0511d9d4`
- Checkout (desativado): https://pay.kiwify.com.br/JQayiF4
- Endpoint preparado: `POST /api/webhooks/kiwify`
- Base: PR #6 (`feat/teste-preco-67`), que alinha a oferta para R$ 67/ano.

## Contrato confirmado na documentação oficial

Fonte principal: https://docs.kiwify.com.br/api-reference/webhooks/receiving
(consultada em 2026-12-08; página atualizada em 2026-11-10).

- Cada evento é um `POST` JSON para a URL cadastrada; a Kiwify acrescenta
  `?signature=` à URL. O token não viaja na requisição.
- `signature` é HMAC-SHA1 hexadecimal minúsculo do **corpo cru**, usando o
  token do webhook como chave. Validar antes do parse, em tempo constante;
  divergência retorna `401`. Sem token configurado, o endpoint retorna `503`.
- Gatilhos e valores recebidos:
  - `compra_aprovada` → `webhook_event_type=order_approved`,
    `order_status=paid`;
  - `compra_reembolsada` → `order_refunded` / `refunded`;
  - `chargeback` → `chargeback` / `chargedback`.
- Resposta `2xx` confirma entrega. Outro status, redirect ou ausência de
  resposta em até 40 segundos é falha; a Kiwify reenvia automaticamente
  algumas vezes, com intervalo crescente de 1 a 10 minutos, e permite reenvio
  manual em **Ver logs**.
- O mesmo evento pode chegar mais de uma vez. A idempotência usa
  `order_id + webhook_event_type`, como recomenda a documentação. A
  assinatura não tem timestamp nem id de entrega, portanto não protege contra
  replay sozinha; a deduplicação é a proteção.
- Troca de token: não há período com dois tokens válidos na Kiwify e reenvios
  antigos podem vir assinados com o token anterior. Para rotacionar sem perda,
  seria preciso aceitar temporariamente os dois tokens no servidor antes da
  troca; este PR aceita um token por vez.
- Não há sandbox. **Testar Webhook** envia dados fictícios com o mesmo
  contrato de assinatura; os ids são aleatórios.
- Eventos de assinatura não se aplicam: o produto é pagamento único, sem
  recorrência. Referência:
  https://docs.kiwify.com.br/api-reference/webhooks/subscription-events

A documentação oficial não publica o schema interno completo de
`Product`, `Customer` e `Commissions`. O parser aceita as variantes conhecidas
(`Product.product_id`, `Customer.email`, `Commissions.charge_amount` em
centavos, como número ou string) e confere de forma estrita produto, valor
(6700 centavos) e moeda quando informada. Antes de publicar, conferir um
**Testar Webhook** real em **Ver logs**: se o payload trouxer moeda, ligar
`KIWIFY_REQUIRE_CURRENCY=true`; se não trouxer, manter `false` e registrar que
a moeda é garantida pela configuração BRL do produto/checkout.

## Comportamento implementado

- Compra aprovada: localiza a conta pelo e-mail da compra e ativa 12 meses a
  partir do processamento. Se já houver acesso vigente mais longo, ele é
  preservado.
- Sem conta: provisiona usuário no Supabase Auth com senha aleatória
  descartável, cria o perfil `pending`, ativa o acesso e envia e-mail de
  definição de senha pelo fluxo existente do Supabase
  (`resetPasswordForEmail` → `/auth/callback?next=/update-password`). Nenhum
  provedor de e-mail novo foi inventado.
- Reembolso/chargeback: revoga o grant daquele pedido e expira o acesso se
  não restar outro grant Kiwify vigente nem acesso Mercado Pago posterior.
  Dados do usuário não são apagados. Se a revogação chegar antes da aprovação,
  fica um tombstone e a aprovação atrasada não reativa o pedido.
- Auditoria/idempotência: migration
  `20261208000100_add_kiwify_webhook.sql` cria `kiwify_webhook_events` e
  `kiwify_access_grants`, com RLS e sem acesso para `anon`/`authenticated`.
  Não grava payload cru nem e-mail em claro (apenas hashes SHA-256).
- Paywall: o CTA Kiwify só aparece com `KIWIFY_CHECKOUT_ENABLED=true`, URL
  exatamente igual à do checkout criado e plano exibido de R$ 67. Com a flag
  desligada (padrão), nada muda e o Mercado Pago continua como está. Com a
  flag ligada, o Mercado Pago permanece visível como alternativa abaixo.
- Expiração: área logada e paywall passam a respeitar `users.expires_at` para
  contas `active` (contas legadas sem `expires_at` não são bloqueadas).

## Variáveis de ambiente

| Variável | Obrigatória | Uso |
| --- | --- | --- |
| `KIWIFY_WEBHOOK_TOKEN` | Para o webhook | Token longo e aleatório cadastrado no webhook da Kiwify. Sem ele, `503`. |
| `KIWIFY_PRODUCT_ID` | Não | Sobrescreve o product_id esperado; padrão é o produto criado. |
| `KIWIFY_REQUIRE_CURRENCY` | Não | `true` exige moeda no payload; padrão `false` (ver acima). |
| `KIWIFY_CHECKOUT_ENABLED` | Não | Só `true` exibe o CTA; padrão desligado. |
| `KIWIFY_CHECKOUT_URL` | Com a flag | Deve ser exatamente `https://pay.kiwify.com.br/JQayiF4`. |
| `NEXT_PUBLIC_SITE_URL` | Para usuário novo | URL HTTPS pública, usada no link de definição de senha. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Sim | Infraestrutura Supabase já existente. |

Nenhum segredo vai para o código ou para este documento.

## Ordem segura de publicação (futura, requer aprovação)

1. Mergear o PR #6 e este PR empilhado, seguindo também a ordem do
   `docs/teste-preco-67.md` para `plans.price` não divergir da oferta.
2. Aplicar a migration no Supabase de produção e conferir tabelas/RLS.
3. Configurar envs na Vercel com `KIWIFY_CHECKOUT_ENABLED=false` e fazer
   deploy. Conferir que `/paywall` continua só com Mercado Pago.
4. Na Kiwify: **Apps → Webhooks → Criar webhook**, produto somente
   “Meu Din Din”, URL `https://meudindinapp.vercel.app/api/webhooks/kiwify`,
   token longo e aleatório igual ao `KIWIFY_WEBHOOK_TOKEN`, gatilhos
   `compra_aprovada`, `compra_reembolsada` e `chargeback`.
5. Usar **Testar Webhook** e conferir em **Ver logs** + tabela
   `kiwify_webhook_events`. Atenção: o teste usa ids fictícios, então o
   endpoint deve recusar por produto/valor divergente sem ativar ninguém;
   isso valida assinatura e recusa segura, não a ativação.
6. Teste controlado de ativação: com checkout ainda desativado para o
   público, fazer uma compra real própria de R$ 67 somente após aprovação
   explícita, conferir grant, `plan_status`, `expires_at` (+12 meses) e
   e-mail de senha em conta nova; depois reembolsar essa compra de teste e
   conferir a revogação. Sem compra de teste, a ativação real permanece não
   comprovada ponta a ponta.
7. Só então ativar o checkout na Kiwify, ligar
   `KIWIFY_CHECKOUT_ENABLED=true` + `KIWIFY_CHECKOUT_URL` e redeployar.
   Conferir o CTA no paywall e o valor R$ 67,00 no checkout sem pagar.

## Rollback

1. Desligar `KIWIFY_CHECKOUT_ENABLED` (e/ou desativar o checkout na Kiwify):
   o paywall volta a mostrar só Mercado Pago.
2. Desativar o webhook na Kiwify para parar novas entregas; eventos já
   processados permanecem auditáveis nas tabelas.
3. Não apagar grants/eventos nem usuários provisionados. Acesso já concedido
   continua até `expires_at`, salvo revogação manual decidida caso a caso.
4. Reverter o deploy do código, se necessário, mantendo as tabelas (são
   aditivas e não afetam o fluxo Mercado Pago).
