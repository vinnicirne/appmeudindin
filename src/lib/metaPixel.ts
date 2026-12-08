import { MEU_DIN_DIN_OFFER } from './offer'

/**
 * Meta Pixel do Meu Din Din.
 *
 * O ID é público (aparece no código da página) e fica como fallback para a
 * instalação funcionar em produção sem depender de uma env var ainda não
 * configurada. Para trocar o pixel, defina NEXT_PUBLIC_META_PIXEL_ID com o
 * novo ID; para desligar sem reverter código, defina o valor `off` e faça
 * um novo deploy.
 */
export const DEFAULT_META_PIXEL_ID = '1867731587501246'

const PIXEL_ID_PATTERN = /^\d{5,20}$/
const DISABLED_VALUES = new Set(['off', 'disabled', 'none', 'false'])

export function resolveMetaPixelId(
  envValue: string | undefined,
): string | null {
  const value = envValue?.trim()
  if (!value) return DEFAULT_META_PIXEL_ID
  if (DISABLED_VALUES.has(value.toLowerCase())) return null
  // Valor configurado mas inválido: não disparar para um pixel errado.
  return PIXEL_ID_PATTERN.test(value) ? value : null
}

// Acesso direto para o Next.js embutir a variável pública no bundle.
export const META_PIXEL_ID = resolveMetaPixelId(
  process.env.NEXT_PUBLIC_META_PIXEL_ID,
)

/**
 * Somente páginas públicas de marketing. Nunca login, cadastro, paywall ou
 * qualquer área autenticada/financeira.
 */
const META_PIXEL_PATHS = new Set(['/', '/demo'])

export function isMetaPixelPath(pathname: string | null | undefined) {
  return pathname != null && META_PIXEL_PATHS.has(pathname)
}

export type MetaPixelEventName = 'PageView' | 'ViewContent' | 'InitiateCheckout'

export type MetaPixelEventParams = {
  content_name: string
  content_type: string
  currency: string
  value: number
}

const offerParams: MetaPixelEventParams = {
  content_name: 'Meu Din Din',
  content_type: 'product',
  currency: MEU_DIN_DIN_OFFER.currency,
  value: MEU_DIN_DIN_OFFER.price,
}

export function viewContentParams(): MetaPixelEventParams {
  return { ...offerParams }
}

export function initiateCheckoutParams(): MetaPixelEventParams {
  return { ...offerParams }
}

export type FbqFunction = (
  command: 'track',
  eventName: MetaPixelEventName,
  params?: MetaPixelEventParams,
) => void

/**
 * Dispara um evento se o pixel já estiver carregado. Nunca lança erro e
 * nunca bloqueia a navegação: sem fbq (bloqueador, script ainda carregando
 * ou pixel desligado), simplesmente não faz nada. Nenhum dado pessoal ou
 * financeiro é enviado — apenas nome do produto, moeda e preço público.
 */
export function trackMetaEvent(
  eventName: MetaPixelEventName,
  params: MetaPixelEventParams | undefined,
  fbq: FbqFunction | undefined,
) {
  if (typeof fbq !== 'function') return false
  try {
    if (params) fbq('track', eventName, params)
    else fbq('track', eventName)
    return true
  } catch {
    return false
  }
}

export function trackInitiateCheckout(fbq: FbqFunction | undefined) {
  return trackMetaEvent('InitiateCheckout', initiateCheckoutParams(), fbq)
}

/**
 * Bootstrap oficial do Meta Pixel, com a configuração automática desligada
 * para o Meta não criar eventos por conta própria (cliques em botões etc.).
 * Só os eventos explícitos deste código são enviados.
 */
export function metaPixelBootstrapScript(pixelId: string) {
  if (!PIXEL_ID_PATTERN.test(pixelId)) return ''
  return [
    `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');`,
    `fbq('set','autoConfig',false,'${pixelId}');`,
    `fbq('init','${pixelId}');`,
  ].join('')
}

/**
 * Script inline das páginas públicas: inicializa o pixel e enfileira os
 * eventos da página antes mesmo de o fbevents.js terminar de carregar.
 */
export function metaPixelPageScript(
  pixelId: string,
  { viewContent = false }: { viewContent?: boolean } = {},
) {
  const bootstrap = metaPixelBootstrapScript(pixelId)
  if (!bootstrap) return ''
  const events = [`fbq('track','PageView');`]
  if (viewContent) {
    events.push(
      `fbq('track','ViewContent',${JSON.stringify(viewContentParams())});`,
    )
  }
  return bootstrap + events.join('')
}
