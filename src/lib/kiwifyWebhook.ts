import { createHmac, timingSafeEqual } from 'node:crypto'
import { MEU_DIN_DIN_OFFER } from './offer'

export const KIWIFY_PRODUCT_ID = '8737f450-f315-11f1-98f6-db4f0511d9d4'
export const KIWIFY_CHECKOUT_URL = 'https://pay.kiwify.com.br/JQayiF4'
export const KIWIFY_EXPECTED_AMOUNT_CENTS = MEU_DIN_DIN_OFFER.price * 100
export const KIWIFY_EXPECTED_CURRENCY = MEU_DIN_DIN_OFFER.currency

export type KiwifyEventKind = 'approved' | 'refunded' | 'chargeback' | 'ignored'

export interface KiwifyEvent {
  kind: KiwifyEventKind
  eventType: string
  orderId: string
  orderStatus: string
  productId: string
  amountCents: number
  currency: string | null
  customerEmail: string
  customerName: string | null
  customerPhone: string | null
}

export class KiwifyWebhookError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 400,
  ) {
    super(message)
    this.name = 'KiwifyWebhookError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {}
}

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  }
  return null
}

function amountCents(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value)) return value
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim())
    return Number.isSafeInteger(parsed) ? parsed : null
  }
  return null
}

/**
 * A Kiwify assina o corpo cru com HMAC-SHA1 (chave = token do webhook) e
 * envia o hex minúsculo no parâmetro `signature` da query string.
 * Nunca recalcule sobre JSON reserializado.
 */
export function verifyKiwifySignature(
  rawBody: string,
  signature: string | null,
  token: string | undefined,
): boolean {
  if (!token || !signature || !/^[a-f0-9]{40}$/.test(signature)) return false
  const expected = createHmac('sha1', token).update(rawBody, 'utf8').digest()
  const received = Buffer.from(signature, 'hex')
  return received.length === expected.length && timingSafeEqual(received, expected)
}

const EVENT_KIND: Record<string, { kind: KiwifyEventKind; status: string }> = {
  order_approved: { kind: 'approved', status: 'paid' },
  order_refunded: { kind: 'refunded', status: 'refunded' },
  chargeback: { kind: 'chargeback', status: 'chargedback' },
}

/**
 * Normaliza e valida o payload. Os objetos internos (Product/Customer/
 * Commissions) não têm schema completo publicado pela Kiwify, por isso os
 * leitores aceitam as variantes conhecidas — mas produto, valor e moeda
 * (quando informada) são conferidos de forma estrita.
 */
export function parseKiwifyEvent(
  payload: unknown,
  options: {
    expectedProductId?: string
    expectedAmountCents?: number
    expectedCurrency?: string
    requireCurrency?: boolean
  } = {},
): KiwifyEvent {
  if (!isRecord(payload)) {
    throw new KiwifyWebhookError('invalid_payload', 'Payload do webhook inválido.')
  }

  const eventType = firstString(payload.webhook_event_type)
  const orderId = firstString(payload.order_id)
  const orderStatus = firstString(payload.order_status)
  if (!eventType || !orderId || !orderStatus) {
    throw new KiwifyWebhookError('invalid_payload', 'Evento sem tipo, pedido ou status.')
  }

  const product = record(payload.Product ?? payload.product)
  const customer = record(payload.Customer ?? payload.customer)
  const commissions = record(payload.Commissions ?? payload.commissions)

  const productId = firstString(product.product_id, product.id, payload.product_id)
  const amount = amountCents(
    commissions.charge_amount ?? commissions.amount ?? payload.charge_amount,
  )
  const currency = firstString(
    payload.currency,
    commissions.currency,
    commissions.charge_currency,
    commissions.product_base_price_currency,
    product.currency,
  )?.toUpperCase() ?? null
  const customerEmail = firstString(customer.email, payload.customer_email)?.toLowerCase() ?? null

  if (!productId || amount === null || !customerEmail || !customerEmail.includes('@')) {
    throw new KiwifyWebhookError('invalid_payload', 'Evento sem produto, valor ou e-mail válido.')
  }

  const expectedProductId = options.expectedProductId ?? KIWIFY_PRODUCT_ID
  if (productId !== expectedProductId) {
    throw new KiwifyWebhookError('unexpected_product', 'Produto diferente do Meu Din Din.', 422)
  }

  const expectedAmount = options.expectedAmountCents ?? KIWIFY_EXPECTED_AMOUNT_CENTS
  if (amount !== expectedAmount) {
    throw new KiwifyWebhookError('unexpected_amount', 'Valor diferente do esperado.', 422)
  }

  const expectedCurrency = options.expectedCurrency ?? KIWIFY_EXPECTED_CURRENCY
  if (currency !== null && currency !== expectedCurrency) {
    throw new KiwifyWebhookError('unexpected_currency', 'Moeda diferente da esperada.', 422)
  }
  if (currency === null && options.requireCurrency) {
    throw new KiwifyWebhookError('missing_currency', 'Moeda não informada no evento.', 422)
  }

  const mapped = EVENT_KIND[eventType]
  if (mapped && orderStatus !== mapped.status) {
    throw new KiwifyWebhookError(
      'status_mismatch',
      'Status do pedido incompatível com o tipo do evento.',
      422,
    )
  }

  return {
    kind: mapped?.kind ?? 'ignored',
    eventType,
    orderId,
    orderStatus,
    productId,
    amountCents: amount,
    currency,
    customerEmail,
    customerName: firstString(customer.full_name, customer.name),
    customerPhone: firstString(customer.mobile, customer.phone),
  }
}

export function addTwelveMonths(from: Date): Date {
  const until = new Date(from)
  until.setUTCFullYear(until.getUTCFullYear() + 1)
  return until
}

/** Checkout só aparece com flag ligada e URL exatamente a do produto criado. */
export function kiwifyCheckoutUrlFromEnv(env: Record<string, string | undefined>): string | null {
  if (env.KIWIFY_CHECKOUT_ENABLED !== 'true') return null
  const url = env.KIWIFY_CHECKOUT_URL?.trim()
  return url === KIWIFY_CHECKOUT_URL ? url : null
}
