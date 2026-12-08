import { createHash, randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/utils/supabase/admin'
import {
  KIWIFY_PRODUCT_ID,
  KiwifyWebhookError,
  parseKiwifyEvent,
  verifyKiwifySignature,
  type KiwifyEvent,
} from '@/lib/kiwifyWebhook'
import {
  processKiwifyEvent,
  type KiwifyDeps,
  type KiwifyGrant,
  type KiwifyUser,
} from '@/lib/kiwifyProcessing'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_BODY_BYTES = 256 * 1024
const PROCESSING_STALE_MS = 5 * 60 * 1000

type AdminClient = ReturnType<typeof createAdminClient>

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}

function toUser(row: Record<string, unknown> | null): KiwifyUser | null {
  if (!row || typeof row.id !== 'string') return null
  return {
    id: row.id,
    role: typeof row.role === 'string' ? row.role : null,
    planStatus: typeof row.plan_status === 'string' ? row.plan_status : null,
    expiresAt: typeof row.expires_at === 'string' ? row.expires_at : null,
    mpPaymentId: typeof row.mp_payment_id === 'string' ? row.mp_payment_id : null,
  }
}

function toGrant(row: Record<string, unknown> | null): KiwifyGrant | null {
  if (!row || typeof row.order_id !== 'string') return null
  return {
    orderId: row.order_id,
    userId: typeof row.user_id === 'string' ? row.user_id : null,
    status: row.status === 'revoked' ? 'revoked' : 'active',
    accessUntil: typeof row.access_until === 'string' ? row.access_until : null,
    provisionedUser: row.provisioned_user === true,
    passwordEmailSentAt:
      typeof row.password_email_sent_at === 'string' ? row.password_email_sent_at : null,
  }
}

function createDeps(admin: AdminClient): KiwifyDeps {
  const userColumns = 'id, role, plan_status, expires_at, mp_payment_id'
  const grantColumns =
    'order_id, user_id, status, access_until, provisioned_user, password_email_sent_at'

  async function getGrant(orderId: string): Promise<KiwifyGrant | null> {
    const { data, error } = await admin
      .from('kiwify_access_grants')
      .select(grantColumns)
      .eq('order_id', orderId)
      .maybeSingle()
    if (error) throw error
    return toGrant(data)
  }

  async function getUserById(userId: string): Promise<KiwifyUser | null> {
    const { data, error } = await admin
      .from('users')
      .select(userColumns)
      .eq('id', userId)
      .maybeSingle()
    if (error) throw error
    return toUser(data)
  }

  return {
    async claimEvent(event, payloadHash) {
      const { error } = await admin.from('kiwify_webhook_events').insert({
        order_id: event.orderId,
        event_type: event.eventType,
        order_status: event.orderStatus,
        product_id: event.productId,
        amount_cents: event.amountCents,
        currency: event.currency,
        customer_email_hash: sha256(event.customerEmail),
        payload_hash: payloadHash,
        status: 'processing',
      })
      if (!error) return 'claimed'
      if (error.code !== '23505') throw error

      const { data: existing, error: readError } = await admin
        .from('kiwify_webhook_events')
        .select('status, attempts, received_at')
        .eq('order_id', event.orderId)
        .eq('event_type', event.eventType)
        .single()
      if (readError) throw readError
      if (existing.status === 'processed') return 'duplicate'

      const receivedAt = new Date(existing.received_at).getTime()
      if (
        existing.status === 'processing' &&
        Date.now() - receivedAt < PROCESSING_STALE_MS
      ) {
        return 'in_progress'
      }

      const { data: reclaimed, error: updateError } = await admin
        .from('kiwify_webhook_events')
        .update({
          status: 'processing',
          attempts: Number(existing.attempts ?? 1) + 1,
          error_code: null,
          received_at: new Date().toISOString(),
          payload_hash: payloadHash,
        })
        .eq('order_id', event.orderId)
        .eq('event_type', event.eventType)
        .eq('status', existing.status)
        .eq('received_at', existing.received_at)
        .select('order_id')
        .maybeSingle()
      if (updateError) throw updateError
      return reclaimed ? 'claimed' : 'in_progress'
    },

    async completeEvent(event, userId) {
      const { error } = await admin
        .from('kiwify_webhook_events')
        .update({
          status: 'processed',
          user_id: userId,
          error_code: null,
          processed_at: new Date().toISOString(),
        })
        .eq('order_id', event.orderId)
        .eq('event_type', event.eventType)
      if (error) throw error
    },

    async failEvent(event, errorCode) {
      const { error } = await admin
        .from('kiwify_webhook_events')
        .update({ status: 'failed', error_code: errorCode.slice(0, 80) })
        .eq('order_id', event.orderId)
        .eq('event_type', event.eventType)
      if (error) throw error
    },

    getGrant,
    getUserById,

    async findUserByEmail(email) {
      const { data, error } = await admin
        .from('users')
        .select(userColumns)
        .ilike('email', escapeLike(email))
        .limit(2)
      if (error) throw error
      if (!data || data.length === 0) return null
      if (data.length > 1) {
        throw new KiwifyWebhookError(
          'ambiguous_user',
          'Mais de uma conta com o e-mail da compra.',
          500,
        )
      }
      return toUser(data[0])
    },

    async provisionUser(event) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
      if (!siteUrl || !siteUrl.startsWith('https://')) {
        throw new KiwifyWebhookError(
          'missing_site_url',
          'NEXT_PUBLIC_SITE_URL HTTPS não configurada.',
          500,
        )
      }

      let authUserId: string | null = null
      const { data, error } = await admin.auth.admin.createUser({
        email: event.customerEmail,
        password: `${randomBytes(32).toString('base64url')}Aa1!`,
        email_confirm: true,
        user_metadata: {
          name: event.customerName,
          phone: event.customerPhone,
          source: 'kiwify',
        },
      })
      if (data.user) authUserId = data.user.id

      if (!authUserId) {
        const alreadyRegistered = /already.*registered/i.test(error?.message ?? '')
        if (!alreadyRegistered) throw error ?? new Error('Falha ao provisionar usuário.')
        for (let page = 1; page <= 20 && !authUserId; page += 1) {
          const { data: list, error: listError } = await admin.auth.admin.listUsers({
            page,
            perPage: 1000,
          })
          if (listError) throw listError
          const found = list.users.find(
            (candidate) => candidate.email?.toLowerCase() === event.customerEmail,
          )
          if (found) authUserId = found.id
          if (list.users.length < 1000) break
        }
      }
      if (!authUserId) {
        throw new KiwifyWebhookError('provision_failed', 'Conta não localizada.', 500)
      }

      const { error: upsertError } = await admin.from('users').upsert(
        {
          id: authUserId,
          name: event.customerName,
          email: event.customerEmail,
          phone: event.customerPhone,
          plan_status: 'pending',
        },
        { onConflict: 'id', ignoreDuplicates: true },
      )
      if (upsertError) throw upsertError

      const user = await getUserById(authUserId)
      if (!user) {
        throw new KiwifyWebhookError('provision_failed', 'Perfil não criado.', 500)
      }
      return user
    },

    async upsertActiveGrant({ event, userId, accessUntil, provisionedUser }) {
      const { error } = await admin.from('kiwify_access_grants').insert({
        order_id: event.orderId,
        product_id: event.productId,
        user_id: userId,
        customer_email_hash: sha256(event.customerEmail),
        status: 'active',
        access_until: accessUntil.toISOString(),
        provisioned_user: provisionedUser,
      })
      if (!error) {
        const grant = await getGrant(event.orderId)
        if (!grant) throw new Error('Grant não gravado.')
        return grant
      }
      if (error.code !== '23505') throw error

      const existing = await getGrant(event.orderId)
      if (!existing || existing.status === 'revoked') {
        if (existing) return existing
        throw error
      }
      const { data, error: updateError } = await admin
        .from('kiwify_access_grants')
        .update({
          user_id: userId,
          access_until: accessUntil.toISOString(),
          provisioned_user: existing.provisionedUser || provisionedUser,
          updated_at: new Date().toISOString(),
        })
        .eq('order_id', event.orderId)
        .eq('status', 'active')
        .select(grantColumns)
        .maybeSingle()
      if (updateError) throw updateError
      const grant = toGrant(data) ?? (await getGrant(event.orderId))
      if (!grant) throw new Error('Grant não atualizado.')
      return grant
    },

    async revokeGrant(event, userId) {
      const now = new Date().toISOString()
      const { error } = await admin.from('kiwify_access_grants').insert({
        order_id: event.orderId,
        product_id: event.productId,
        user_id: userId,
        customer_email_hash: sha256(event.customerEmail),
        status: 'revoked',
        revoked_event_type: event.eventType,
        revoked_at: now,
      })
      if (!error) return getGrant(event.orderId)
      if (error.code !== '23505') throw error

      const { data, error: updateError } = await admin
        .from('kiwify_access_grants')
        .update({
          status: 'revoked',
          user_id: userId,
          revoked_event_type: event.eventType,
          revoked_at: now,
          updated_at: now,
        })
        .eq('order_id', event.orderId)
        .select(grantColumns)
        .maybeSingle()
      if (updateError) throw updateError
      return toGrant(data)
    },

    async listActiveGrants(userId) {
      const { data, error } = await admin
        .from('kiwify_access_grants')
        .select(grantColumns)
        .eq('user_id', userId)
        .eq('status', 'active')
      if (error) throw error
      return (data ?? [])
        .map((row) => toGrant(row))
        .filter((grant): grant is KiwifyGrant => grant !== null)
    },

    async setUserAccess(userId, access) {
      const { error } = await admin
        .from('users')
        .update({
          plan_status: access.planStatus,
          expires_at: access.expiresAt.toISOString(),
          ...(access.activatedAt
            ? { activated_at: access.activatedAt.toISOString() }
            : {}),
        })
        .eq('id', userId)
      if (error) throw error
    },

    async sendPasswordEmail(email) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
      if (!supabaseUrl || !anonKey || !siteUrl?.startsWith('https://')) {
        throw new KiwifyWebhookError(
          'missing_email_config',
          'Configuração de e-mail do Supabase incompleta.',
          500,
        )
      }
      const supabase = createClient(supabaseUrl, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${siteUrl.replace(/\/$/, '')}/auth/callback?next=/update-password`,
      })
      if (error) throw error
    },

    async markPasswordEmailSent(orderId, sentAt) {
      const { error } = await admin
        .from('kiwify_access_grants')
        .update({
          password_email_sent_at: sentAt.toISOString(),
          updated_at: sentAt.toISOString(),
        })
        .eq('order_id', orderId)
      if (error) throw error
    },
  }
}

export async function POST(request: NextRequest) {
  const token = process.env.KIWIFY_WEBHOOK_TOKEN
  if (!token) {
    return NextResponse.json({ error: 'webhook_not_configured' }, { status: 503 })
  }

  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'payload_too_large' }, { status: 413 })
  }
  if (!verifyKiwifySignature(rawBody, request.nextUrl.searchParams.get('signature'), token)) {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 401 })
  }

  let event: KiwifyEvent
  try {
    event = parseKiwifyEvent(JSON.parse(rawBody), {
      expectedProductId: process.env.KIWIFY_PRODUCT_ID?.trim() || KIWIFY_PRODUCT_ID,
      requireCurrency: process.env.KIWIFY_REQUIRE_CURRENCY === 'true',
    })
  } catch (error) {
    if (error instanceof KiwifyWebhookError) {
      return NextResponse.json({ error: error.code }, { status: error.status })
    }
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  try {
    const result = await processKiwifyEvent(
      event,
      sha256(rawBody),
      createDeps(createAdminClient()),
    )
    if (result.outcome === 'in_progress') {
      return NextResponse.json({ received: false, retry: true }, { status: 409 })
    }
    return NextResponse.json({ received: true, outcome: result.outcome })
  } catch (error) {
    console.error(
      '[Webhook Kiwify] Falha no processamento:',
      error instanceof Error ? error.name : 'unknown',
    )
    return NextResponse.json({ error: 'processing_failed' }, { status: 500 })
  }
}
