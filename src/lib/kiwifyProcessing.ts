import { addTwelveMonths, type KiwifyEvent } from './kiwifyWebhook'

export interface KiwifyUser {
  id: string
  role: string | null
  planStatus: string | null
  expiresAt: string | null
  mpPaymentId: string | null
}

export interface KiwifyGrant {
  orderId: string
  userId: string | null
  status: 'active' | 'revoked'
  accessUntil: string | null
  provisionedUser: boolean
  passwordEmailSentAt: string | null
}

export interface KiwifyDeps {
  claimEvent(event: KiwifyEvent, payloadHash: string): Promise<'claimed' | 'duplicate' | 'in_progress'>
  completeEvent(event: KiwifyEvent, userId: string | null): Promise<void>
  failEvent(event: KiwifyEvent, errorCode: string): Promise<void>
  getGrant(orderId: string): Promise<KiwifyGrant | null>
  findUserByEmail(email: string): Promise<KiwifyUser | null>
  getUserById(userId: string): Promise<KiwifyUser | null>
  provisionUser(event: KiwifyEvent): Promise<KiwifyUser>
  upsertActiveGrant(input: {
    event: KiwifyEvent
    userId: string
    accessUntil: Date
    provisionedUser: boolean
  }): Promise<KiwifyGrant>
  revokeGrant(event: KiwifyEvent, userId: string | null): Promise<KiwifyGrant | null>
  listActiveGrants(userId: string): Promise<KiwifyGrant[]>
  setUserAccess(
    userId: string,
    access: { planStatus: 'active' | 'expired'; expiresAt: Date; activatedAt?: Date },
  ): Promise<void>
  sendPasswordEmail(email: string): Promise<void>
  markPasswordEmailSent(orderId: string, sentAt: Date): Promise<void>
}

export type KiwifyProcessResult =
  | { outcome: 'duplicate' | 'in_progress' | 'ignored'; userId: null }
  | { outcome: 'approved' | 'revoked'; userId: string | null }

function futureDate(value: string | null, now: Date): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) || date <= now ? null : date
}

async function handleApproved(
  event: KiwifyEvent,
  deps: KiwifyDeps,
  now: Date,
): Promise<string> {
  const existingGrant = await deps.getGrant(event.orderId)
  if (existingGrant?.status === 'revoked') {
    // Reembolso/chargeback chegou antes da aprovação: não reativar o pedido.
    return existingGrant.userId ?? ''
  }

  let user = existingGrant?.userId
    ? await deps.getUserById(existingGrant.userId)
    : await deps.findUserByEmail(event.customerEmail)
  let provisionedUser = existingGrant?.provisionedUser ?? false

  if (!user) {
    user = await deps.provisionUser(event)
    provisionedUser = true
  }

  const accessUntil = existingGrant?.accessUntil
    ? new Date(existingGrant.accessUntil)
    : addTwelveMonths(now)

  const grant = await deps.upsertActiveGrant({
    event,
    userId: user.id,
    accessUntil,
    provisionedUser,
  })

  const legacyIndefiniteAccess =
    user.planStatus === 'active' && user.expiresAt === null && !provisionedUser
  if (user.role !== 'admin' && !legacyIndefiniteAccess) {
    const currentUntil = futureDate(user.expiresAt, now)
    const nextUntil =
      currentUntil && currentUntil > accessUntil ? currentUntil : accessUntil
    await deps.setUserAccess(user.id, {
      planStatus: 'active',
      expiresAt: nextUntil,
      activatedAt: now,
    })
  }

  if (grant.provisionedUser && !grant.passwordEmailSentAt) {
    await deps.sendPasswordEmail(event.customerEmail)
    await deps.markPasswordEmailSent(event.orderId, now)
  }

  return user.id
}

async function handleRevoked(
  event: KiwifyEvent,
  deps: KiwifyDeps,
  now: Date,
): Promise<string | null> {
  const grantBefore = await deps.getGrant(event.orderId)
  const user = await deps.findUserByEmail(event.customerEmail)
  const userId = grantBefore?.userId ?? user?.id ?? null

  // Registra tombstone mesmo sem aprovação prévia, para uma aprovação
  // atrasada do mesmo pedido não liberar acesso depois do reembolso.
  await deps.revokeGrant(event, userId)

  if (!user || user.role === 'admin') return userId

  const remaining = (await deps.listActiveGrants(user.id)).filter(
    (grant) => grant.orderId !== event.orderId && futureDate(grant.accessUntil, now),
  )
  if (remaining.length > 0) {
    const nextUntil = remaining
      .map((grant) => new Date(grant.accessUntil as string))
      .sort((a, b) => b.getTime() - a.getTime())[0]
    await deps.setUserAccess(user.id, { planStatus: 'active', expiresAt: nextUntil })
    return user.id
  }

  const currentUntil = futureDate(user.expiresAt, now)
  const revokedUntil = grantBefore?.accessUntil ? new Date(grantBefore.accessUntil) : null
  // Acesso vigente além do período deste pedido, com pagamento Mercado Pago
  // registrado, é de outra compra: não revogar.
  if (
    user.mpPaymentId &&
    currentUntil &&
    (!revokedUntil || currentUntil.getTime() > revokedUntil.getTime())
  ) {
    return user.id
  }

  // Conta legada/manual ativa sem expiração não é derrubada por este pedido.
  if (user.planStatus === 'active' && user.expiresAt !== null) {
    await deps.setUserAccess(user.id, { planStatus: 'expired', expiresAt: now })
  }
  return user.id
}

export async function processKiwifyEvent(
  event: KiwifyEvent,
  payloadHash: string,
  deps: KiwifyDeps,
  now = new Date(),
): Promise<KiwifyProcessResult> {
  const claim = await deps.claimEvent(event, payloadHash)
  if (claim !== 'claimed') return { outcome: claim, userId: null }

  try {
    if (event.kind === 'ignored') {
      await deps.completeEvent(event, null)
      return { outcome: 'ignored', userId: null }
    }
    const userId =
      event.kind === 'approved'
        ? await handleApproved(event, deps, now)
        : await handleRevoked(event, deps, now)
    await deps.completeEvent(event, userId || null)
    return {
      outcome: event.kind === 'approved' ? 'approved' : 'revoked',
      userId: userId || null,
    }
  } catch (error) {
    const code =
      error instanceof Error && 'code' in error
        ? String((error as { code: unknown }).code)
        : 'processing_failed'
    await deps.failEvent(event, code).catch(() => undefined)
    throw error
  }
}
