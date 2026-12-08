import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  KIWIFY_CHECKOUT_URL,
  KIWIFY_PRODUCT_ID,
  kiwifyCheckoutUrlFromEnv,
  parseKiwifyEvent,
  verifyKiwifySignature,
} from './kiwifyWebhook'
import {
  processKiwifyEvent,
  type KiwifyDeps,
  type KiwifyGrant,
  type KiwifyUser,
} from './kiwifyProcessing'
import type { KiwifyEvent } from './kiwifyWebhook'

const payload = {
  webhook_event_type: 'order_approved',
  order_id: 'order-1',
  order_status: 'paid',
  Product: { product_id: KIWIFY_PRODUCT_ID, product_name: 'Meu Din Din' },
  Customer: { full_name: 'Cliente Teste', email: 'Cliente@Example.com' },
  Commissions: { charge_amount: '6700', currency: 'BRL' },
}

describe('assinatura Kiwify', () => {
  it('aceita o vetor oficial HMAC-SHA1 do corpo cru', () => {
    const body =
      '{"order_id":"9b1c2d3e-0000-4000-8000-000000000001","order_status":"paid","webhook_event_type":"order_approved"}'
    expect(
      verifyKiwifySignature(
        body,
        'bf18f352a4f981b91dfa3f6d8742a81080ab8c86',
        'kiwify-token-de-teste',
      ),
    ).toBe(true)
  })

  it('recusa assinatura errada, ausente ou sem token', () => {
    const body = JSON.stringify(payload)
    const signature = createHmac('sha1', 'token').update(body).digest('hex')
    expect(verifyKiwifySignature(body, signature, 'outro')).toBe(false)
    expect(verifyKiwifySignature(body, null, 'token')).toBe(false)
    expect(verifyKiwifySignature(body, signature, undefined)).toBe(false)
  })
})

describe('payload Kiwify', () => {
  it('normaliza compra aprovada de R$ 67', () => {
    expect(parseKiwifyEvent(payload)).toMatchObject({
      kind: 'approved',
      amountCents: 6700,
      currency: 'BRL',
      customerEmail: 'cliente@example.com',
    })
  })

  it('recusa produto, valor, moeda e status divergentes', () => {
    expect(() =>
      parseKiwifyEvent({ ...payload, Product: { product_id: 'outro' } }),
    ).toThrowError(expect.objectContaining({ code: 'unexpected_product' }))
    expect(() =>
      parseKiwifyEvent({
        ...payload,
        Commissions: { charge_amount: 3700, currency: 'BRL' },
      }),
    ).toThrowError(expect.objectContaining({ code: 'unexpected_amount' }))
    expect(() =>
      parseKiwifyEvent({
        ...payload,
        Commissions: { charge_amount: 6700, currency: 'USD' },
      }),
    ).toThrowError(expect.objectContaining({ code: 'unexpected_currency' }))
    expect(() => parseKiwifyEvent({ ...payload, order_status: 'refunded' })).toThrowError(
      expect.objectContaining({ code: 'status_mismatch' }),
    )
  })

  it('classifica reembolso e chargeback', () => {
    expect(
      parseKiwifyEvent({
        ...payload,
        webhook_event_type: 'order_refunded',
        order_status: 'refunded',
      }).kind,
    ).toBe('refunded')
    expect(
      parseKiwifyEvent({
        ...payload,
        webhook_event_type: 'chargeback',
        order_status: 'chargedback',
      }).kind,
    ).toBe('chargeback')
  })

  it('checkout só aparece com flag e URL exata', () => {
    expect(kiwifyCheckoutUrlFromEnv({})).toBeNull()
    expect(
      kiwifyCheckoutUrlFromEnv({
        KIWIFY_CHECKOUT_ENABLED: 'true',
        KIWIFY_CHECKOUT_URL: 'https://example.com/checkout',
      }),
    ).toBeNull()
    expect(
      kiwifyCheckoutUrlFromEnv({
        KIWIFY_CHECKOUT_ENABLED: 'true',
        KIWIFY_CHECKOUT_URL: KIWIFY_CHECKOUT_URL,
      }),
    ).toBe(KIWIFY_CHECKOUT_URL)
  })
})

function fakeDeps(initialUser: KiwifyUser | null) {
  const grants = new Map<string, KiwifyGrant>()
  const claimed = new Set<string>()
  const calls: string[] = []
  let user = initialUser
  const deps: KiwifyDeps = {
    async claimEvent(event) {
      const key = `${event.orderId}:${event.eventType}`
      if (claimed.has(key)) return 'duplicate'
      claimed.add(key)
      return 'claimed'
    },
    async completeEvent() { calls.push('complete') },
    async failEvent() { calls.push('fail') },
    async getGrant(orderId) { return grants.get(orderId) ?? null },
    async findUserByEmail() { return user },
    async getUserById() { return user },
    async provisionUser() {
      calls.push('provision')
      user = {
        id: 'new-user', role: null, planStatus: 'pending',
        expiresAt: null, mpPaymentId: null,
      }
      return user
    },
    async upsertActiveGrant({ event, userId, accessUntil, provisionedUser }) {
      const grant: KiwifyGrant = {
        orderId: event.orderId, userId, status: 'active',
        accessUntil: accessUntil.toISOString(), provisionedUser,
        passwordEmailSentAt: grants.get(event.orderId)?.passwordEmailSentAt ?? null,
      }
      grants.set(event.orderId, grant)
      return grant
    },
    async revokeGrant(event, userId) {
      const previous = grants.get(event.orderId)
      const grant: KiwifyGrant = {
        orderId: event.orderId, userId, status: 'revoked',
        accessUntil: previous?.accessUntil ?? null,
        provisionedUser: previous?.provisionedUser ?? false,
        passwordEmailSentAt: previous?.passwordEmailSentAt ?? null,
      }
      grants.set(event.orderId, grant)
      return grant
    },
    async listActiveGrants() {
      return [...grants.values()].filter((grant) => grant.status === 'active')
    },
    async setUserAccess(_userId, access) {
      calls.push(`access:${access.planStatus}:${access.expiresAt.toISOString()}`)
      if (user) {
        user = { ...user, planStatus: access.planStatus, expiresAt: access.expiresAt.toISOString() }
      }
    },
    async sendPasswordEmail() { calls.push('password-email') },
    async markPasswordEmailSent(orderId, sentAt) {
      const grant = grants.get(orderId)
      if (grant) grants.set(orderId, { ...grant, passwordEmailSentAt: sentAt.toISOString() })
    },
  }
  return { deps, calls, grants, getUser: () => user }
}

const approved = parseKiwifyEvent(payload)
const now = new Date('2026-12-08T12:00:00.000Z')

describe('processamento Kiwify', () => {
  it('ativa usuário existente por 12 meses sem e-mail de senha', async () => {
    const fake = fakeDeps({
      id: 'existing', role: null, planStatus: 'pending',
      expiresAt: null, mpPaymentId: null,
    })
    await expect(processKiwifyEvent(approved, 'hash', fake.deps, now)).resolves.toEqual({
      outcome: 'approved', userId: 'existing',
    })
    expect(fake.calls).toContain('access:active:2027-12-08T12:00:00.000Z')
    expect(fake.calls).not.toContain('password-email')
  })

  it('provisiona usuário novo e envia definição de senha', async () => {
    const fake = fakeDeps(null)
    await processKiwifyEvent(approved, 'hash', fake.deps, now)
    expect(fake.calls).toEqual(expect.arrayContaining(['provision', 'password-email']))
    expect(fake.getUser()?.planStatus).toBe('active')
  })

  it('duplicidade não reprocessa', async () => {
    const fake = fakeDeps({
      id: 'existing', role: null, planStatus: 'pending',
      expiresAt: null, mpPaymentId: null,
    })
    await processKiwifyEvent(approved, 'hash', fake.deps, now)
    const callsAfterFirst = fake.calls.length
    await expect(processKiwifyEvent(approved, 'hash', fake.deps, now)).resolves.toEqual({
      outcome: 'duplicate', userId: null,
    })
    expect(fake.calls).toHaveLength(callsAfterFirst)
  })

  it.each([
    ['order_refunded', 'refunded'],
    ['chargeback', 'chargedback'],
  ])('revoga acesso em %s sem apagar usuário', async (eventType, orderStatus) => {
    const fake = fakeDeps({
      id: 'existing', role: null, planStatus: 'pending',
      expiresAt: null, mpPaymentId: null,
    })
    await processKiwifyEvent(approved, 'hash', fake.deps, now)
    const revoked: KiwifyEvent = {
      ...approved,
      kind: eventType === 'chargeback' ? 'chargeback' : 'refunded',
      eventType,
      orderStatus,
    }
    await expect(processKiwifyEvent(revoked, 'hash2', fake.deps, now)).resolves.toEqual({
      outcome: 'revoked', userId: 'existing',
    })
    expect(fake.getUser()).toMatchObject({ id: 'existing', planStatus: 'expired' })
    expect(fake.grants.get('order-1')?.status).toBe('revoked')
  })
})
