'use server'

import { createHash } from 'node:crypto'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/utils/supabase/server'
import {
  buildOnboardingPlan,
  chooseOnboardingCategory,
  existingOnboardingItemKeys,
  groupPlanByItem,
  ONBOARDING_COOKIE,
  validateOnboardingInput,
  type PlannedOnboardingTransaction,
} from '@/lib/onboarding'

function todayInSaoPaulo() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' }).format(new Date())
}

function deterministicUuid(seed: string) {
  const hex = createHash('sha256').update(seed).digest('hex').slice(0, 32).split('')
  hex[12] = '5'
  hex[16] = ['8', '9', 'a', 'b'][parseInt(hex[16], 16) % 4]
  const value = hex.join('')
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`
}

async function setOnboardingCookie(userId: string, maxAgeDays: number) {
  const cookieStore = await cookies()
  cookieStore.set(ONBOARDING_COOKIE, userId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeDays * 24 * 60 * 60,
    secure: process.env.NODE_ENV === 'production',
  })
}

async function requireActiveUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return { error: 'Não autorizado. Faça login para continuar.' as const }

  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('plan_status, trial_ends_at, role')
    .eq('id', user.id)
    .maybeSingle()
  if (userError || !userData) return { error: 'Não foi possível confirmar sua conta. Tente novamente.' as const }

  const trialValid = userData.plan_status === 'trial'
    && Boolean(userData.trial_ends_at)
    && new Date(userData.trial_ends_at) >= new Date()
  if (userData.role !== 'admin' && userData.plan_status !== 'active' && !trialValid) {
    return { error: 'Sua conta ainda não está ativa para concluir o onboarding.' as const }
  }
  return { supabase, user }
}

function transactionRow(
  userId: string,
  submissionId: string,
  categoryId: string,
  transaction: PlannedOnboardingTransaction,
  withId: boolean,
) {
  const date = new Date(`${transaction.date}T12:00:00-03:00`)
  return {
    ...(withId
      ? { id: deterministicUuid(`${userId}:${submissionId}:${transaction.itemKey}:${transaction.occurrence}`) }
      : {}),
    user_id: userId,
    amount: transaction.amount,
    description: transaction.description,
    title: transaction.description,
    date: date.toISOString(),
    timestamp: date.getTime(),
    category_id: categoryId,
    type: transaction.type,
    is_recurring: transaction.isRecurring,
    installments: transaction.installments,
    notes: transaction.notes,
    is_paid: transaction.isPaid,
  }
}

export async function completeOnboardingAction(input: unknown) {
  const auth = await requireActiveUser()
  if ('error' in auth) return { error: auth.error }
  const { supabase, user } = auth

  const validation = validateOnboardingInput(input)
  if (!validation.ok) return { error: validation.error }
  const value = validation.value
  const plan = buildOnboardingPlan(value, todayInSaoPaulo())

  const [{ data: categories, error: categoriesError }, { data: existing, error: existingError }] = await Promise.all([
    supabase.from('categories').select('id, slug, label, name, user_id, is_active'),
    supabase
      .from('transactions')
      .select('notes')
      .eq('user_id', user.id)
      .ilike('notes', `%[onboarding:${value.submissionId}:%`)
      .limit(1000),
  ])
  if (existingError) return { error: 'Não foi possível verificar envios anteriores. Tente novamente.' }
  if (plan.transactions.length > 0 && (categoriesError || !categories?.length)) {
    return { error: 'Categorias indisponíveis no momento. Tente novamente em instantes.' }
  }

  const alreadyCreated = existingOnboardingItemKeys(
    (existing ?? []).map(row => row.notes as string | null),
    value.submissionId,
  )
  const groups = groupPlanByItem(plan.transactions)

  for (const [itemKey, transactions] of groups) {
    if (alreadyCreated.has(itemKey)) continue
    const first = transactions[0]
    const categoryId = chooseOnboardingCategory(categories ?? [], first.kind, first.name)
    if (!categoryId) return { error: 'Categorias indisponíveis no momento. Tente novamente em instantes.' }

    const rowsWithId = transactions.map(tx => transactionRow(user.id, value.submissionId, categoryId, tx, true))
    const { error } = await supabase.from('transactions').insert(rowsWithId)
    if (!error) continue
    // Reenvio do mesmo item: os IDs determinísticos já existem.
    if (error.code === '23505') continue
    // Esquema legado sem ID UUID/texto: repete sem ID; o marcador em notes
    // continua protegendo contra reenvio após uma conclusão bem-sucedida.
    if (error.code === '22P02') {
      const rowsWithoutId = transactions.map(tx => transactionRow(user.id, value.submissionId, categoryId, tx, false))
      const { error: fallbackError } = await supabase.from('transactions').insert(rowsWithoutId)
      if (!fallbackError || fallbackError.code === '23505') continue
      return { error: 'Não foi possível salvar seus lançamentos. Confira os dados e tente novamente.' }
    }
    return { error: 'Não foi possível salvar seus lançamentos. Confira os dados e tente novamente.' }
  }

  if (value.goal) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
    const goalClient = url && serviceKey
      ? createAdminClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })
      : supabase
    const goalRow = {
      id: deterministicUuid(`${user.id}:${value.submissionId}:goal`),
      user_id: user.id,
      title: value.goal.title,
      target_amount: value.goal.targetAmount,
      current_amount: value.goal.currentAmount,
      target_date: null,
      icon: 'savings',
      color: 'bg-emerald-500',
    }
    const { error } = await goalClient.from('goals').insert(goalRow)
    if (error && error.code !== '23505') {
      if (error.code === '22P02') {
        const goalWithoutId = {
          user_id: goalRow.user_id,
          title: goalRow.title,
          target_amount: goalRow.target_amount,
          current_amount: goalRow.current_amount,
          target_date: goalRow.target_date,
          icon: goalRow.icon,
          color: goalRow.color,
        }
        const { error: fallbackError } = await goalClient.from('goals').insert(goalWithoutId)
        if (fallbackError && fallbackError.code !== '23505') {
          return { error: 'Lançamentos salvos, mas não foi possível salvar a meta. Tente concluir novamente.' }
        }
      } else {
        return { error: 'Lançamentos salvos, mas não foi possível salvar a meta. Tente concluir novamente.' }
      }
    }
  }

  await setOnboardingCookie(user.id, 365)
  revalidatePath('/app')
  revalidatePath('/saude-financeira')
  revalidatePath('/transactions')
  revalidatePath('/planning')
  return { success: true, alreadyCompleted: alreadyCreated.size > 0 }
}

export async function skipOnboardingAction() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return { error: 'Não autorizado. Faça login para continuar.' }
  await setOnboardingCookie(user.id, 180)
  return { success: true }
}
