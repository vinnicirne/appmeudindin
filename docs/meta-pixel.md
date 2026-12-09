# Meta Pixel do Meu Din Din

Instalação do Meta Pixel (dataset `meudindin`, ID `1867731587501246`) para
medir o funil público antes da campanha. Este PR **não** faz merge nem
deploy; a ativação em produção depende de aprovação e do deploy normal.

## Onde o pixel roda

Somente nas páginas públicas de marketing:

| Página | Eventos |
| --- | --- |
| `/` (landing) | `PageView` e `ViewContent` (`content_name: Meu Din Din`, `value: 67`, `currency: BRL`) |
| `/demo` | `PageView` e `ViewContent` (`content_name: Meu Din Din`, `value: 67`, `currency: BRL`) |

O pixel **não** é instalado em login, cadastro, paywall nem em qualquer
área autenticada ou financeira. A configuração automática do Meta
(`autoConfig`) fica desligada: só os eventos explícitos acima são
enviados, sem dados pessoais ou financeiros. Não há evento `Purchase`
neste site — a compra acontece no checkout da Kiwify, onde o pixel deve
ser configurado separadamente no produto.

## InitiateCheckout: decisão pendente

O helper `trackInitiateCheckout` existe e está testado em
`src/lib/metaPixel.ts`, mas **não está ligado a nenhum clique**, porque
hoje o único CTA que leva ao checkout da Kiwify fica no `/paywall`, uma
tela autenticada, e os CTAs da landing/demo levam ao `/cadastro` — não
são checkout. Disparar `InitiateCheckout` no clique de cadastro inflaria
o funil, e carregar o pixel no paywall quebraria a regra de não instalar
o pixel em área autenticada. Para ter esse evento no site, é preciso
decidir uma das opções:

1. autorizar o pixel somente no clique do CTA Kiwify do paywall; ou
2. mudar o funil público para um CTA direto ao checkout.

Enquanto isso, o início de checkout e a compra podem ser medidos pelo
pixel configurado no checkout da Kiwify, se ele estiver ativo lá.

## Configuração

| Variável | Obrigatória | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_META_PIXEL_ID` | Não | Sem ela, vale o ID padrão `1867731587501246` em `src/lib/metaPixel.ts`. Um ID válido substitui o padrão; `off` desliga o pixel; valor inválido também não dispara. |

O ID do pixel é público (aparece no código da página); não é segredo.

## Verificação após o deploy (futura, requer aprovação)

1. Abrir `https://meudindinapp.vercel.app/` e `/demo` e conferir no
   Gerenciador de Eventos (ou na extensão Meta Pixel Helper) `PageView`
   e `ViewContent` nas duas, com valor 67 e moeda BRL.
2. Abrir `/login`, `/cadastro` e uma tela logada e conferir que nenhum
   evento do pixel é disparado nelas.
3. Só então usar o dataset na campanha; eventos de compra dependem do
   pixel no checkout da Kiwify.

## Rollback

Definir `NEXT_PUBLIC_META_PIXEL_ID=off` na Vercel e redeployar, ou
reverter o deploy deste PR. Nenhum dado do app é afetado.
