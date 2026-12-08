import type { Category } from './categoryUtils'

export const ONBOARDING_COOKIE = 'mdd_onboarding_done'
export const MAX_FIXED_BILLS = 12
export const MAX_DEBTS = 8
export const MAX_INSTALLMENTS = 48
const MAX_AMOUNT = 10_000_000

export interface OnboardingBillInput {
  name?: unknown
  amount?: unknown
  day?: unknown
}

export interface OnboardingDebtInput extends OnboardingBillInput {
  remainingInstallments?: unknown
}

export interface OnboardingInput {
  submissionId?: unknown
  income?: { amount?: unknown; day?: unknown } | null
  fixedBills?: unknown
  debts?: unknown
  goal?: { title?: unknown; targetAmount?: unknown; currentAmount?: unknown } | null
}

export interface NormalizedBill {
  name: string
  amount: number
  day: number
}

export interface NormalizedDebt extends NormalizedBill {
  remainingInstallments: number | null
}

export interface NormalizedOnboarding {
  submissionId: string
  income: { amount: number; day: number } | null
  fixedBills: NormalizedBill[]
  debts: NormalizedDebt[]
  goal: { title: string; targetAmount: number; currentAmount: number } | null
}

export type OnboardingValidation =
  | { ok: true; value: NormalizedOnboarding }
  | { ok: false; error: string }

export interface PlannedOnboardingTransaction {
  itemKey: string
  occurrence: number
  kind: 'income' | 'fixed' | 'debt'
  name: string
  description: string
  amount: number
  /** YYYY-MM-DD */
  date: string
  type: 'INCOME' | 'EXPENSE'
  isRecurring: boolean
  isPaid: boolean
  installments: { current: number; total: number } | null
  notes: string
}

export interface OnboardingPlan {
  transactions: PlannedOnboardingTransaction[]
  totals: {
    income: number
    fixedBills: number
    debtsMonthly: number
    estimatedLeftover: number
  }
}

/** Aceita número ou texto em pt-BR ("1.234,56", "R$ 500", "500.50"). */
export function parseMoneyInput(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value * 100) / 100 : null
  }
  if (typeof value !== 'string') return null
  const cleaned = value.trim().replace(/R\$\s?/gi, '').replace(/\s/g, '')
  if (!cleaned) return null
  let normalized: string
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '')
  } else {
    normalized = cleaned
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : null
}

function parseDay(value: unknown): number | null {
  const day = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 31 ? day : null
}

function cleanName(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, 80) : ''
}

function isBlankBill(item: OnboardingBillInput): boolean {
  const amountBlank = item.amount === undefined || item.amount === null || item.amount === ''
  return cleanName(item.name) === '' && amountBlank
}

function normalizeBill(item: unknown, label: string): { value: NormalizedBill } | { error: string } {
  if (!item || typeof item !== 'object') return { error: `${label}: item inválido.` }
  const bill = item as OnboardingBillInput
  const name = cleanName(bill.name)
  const amount = parseMoneyInput(bill.amount)
  const day = parseDay(bill.day)
  if (!name) return { error: `${label}: informe o nome.` }
  if (amount === null || amount <= 0 || amount > MAX_AMOUNT) {
    return { error: `${label} "${name}": informe um valor válido maior que zero.` }
  }
  if (day === null) return { error: `${label} "${name}": o dia deve estar entre 1 e 31.` }
  return { value: { name, amount, day } }
}

export function validateOnboardingInput(input: unknown): OnboardingValidation {
  if (!input || typeof input !== 'object') return { ok: false, error: 'Dados do onboarding inválidos.' }
  const data = input as OnboardingInput

  const submissionId = typeof data.submissionId === 'string' ? data.submissionId.trim() : ''
  if (!/^[A-Za-z0-9-]{8,64}$/.test(submissionId)) {
    return { ok: false, error: 'Identificador de envio inválido. Recarregue a página e tente novamente.' }
  }

  let income: NormalizedOnboarding['income'] = null
  const incomeAmountRaw = data.income?.amount
  if (incomeAmountRaw !== undefined && incomeAmountRaw !== null && incomeAmountRaw !== '') {
    const amount = parseMoneyInput(incomeAmountRaw)
    const day = parseDay(data.income?.day)
    if (amount === null || amount <= 0 || amount > MAX_AMOUNT) {
      return { ok: false, error: 'Informe um valor de renda válido maior que zero, ou deixe em branco.' }
    }
    if (day === null) return { ok: false, error: 'O dia da renda deve estar entre 1 e 31.' }
    income = { amount, day }
  }

  if (!Array.isArray(data.fixedBills ?? []) || !Array.isArray(data.debts ?? [])) {
    return { ok: false, error: 'Listas de contas inválidas.' }
  }
  const rawBills = (data.fixedBills ?? []) as unknown[]
  const rawDebts = (data.debts ?? []) as unknown[]
  if (rawBills.length > MAX_FIXED_BILLS) return { ok: false, error: `Informe no máximo ${MAX_FIXED_BILLS} contas fixas.` }
  if (rawDebts.length > MAX_DEBTS) return { ok: false, error: `Informe no máximo ${MAX_DEBTS} dívidas ou cartões.` }

  const fixedBills: NormalizedBill[] = []
  for (const item of rawBills) {
    if (item && typeof item === 'object' && isBlankBill(item as OnboardingBillInput)) continue
    const result = normalizeBill(item, 'Conta fixa')
    if ('error' in result) return { ok: false, error: result.error }
    fixedBills.push(result.value)
  }

  const debts: NormalizedDebt[] = []
  for (const item of rawDebts) {
    if (item && typeof item === 'object' && isBlankBill(item as OnboardingBillInput)) continue
    const result = normalizeBill(item, 'Dívida/cartão')
    if ('error' in result) return { ok: false, error: result.error }
    const rawRemaining = (item as OnboardingDebtInput).remainingInstallments
    let remainingInstallments: number | null = null
    if (rawRemaining !== undefined && rawRemaining !== null && rawRemaining !== '') {
      const parsed = typeof rawRemaining === 'string' ? Number(rawRemaining) : rawRemaining
      if (typeof parsed !== 'number' || !Number.isInteger(parsed) || parsed < 1 || parsed > MAX_INSTALLMENTS) {
        return { ok: false, error: `Dívida/cartão "${result.value.name}": parcelas restantes devem estar entre 1 e ${MAX_INSTALLMENTS}.` }
      }
      remainingInstallments = parsed
    }
    debts.push({ ...result.value, remainingInstallments })
  }

  let goal: NormalizedOnboarding['goal'] = null
  const goalTargetRaw = data.goal?.targetAmount
  if (goalTargetRaw !== undefined && goalTargetRaw !== null && goalTargetRaw !== '') {
    const targetAmount = parseMoneyInput(goalTargetRaw)
    const currentRaw = data.goal?.currentAmount
    const currentAmount = currentRaw === undefined || currentRaw === null || currentRaw === ''
      ? 0
      : parseMoneyInput(currentRaw)
    if (targetAmount === null || targetAmount <= 0 || targetAmount > MAX_AMOUNT) {
      return { ok: false, error: 'Informe um valor de meta válido maior que zero, ou deixe em branco.' }
    }
    if (currentAmount === null || currentAmount < 0 || currentAmount > targetAmount) {
      return { ok: false, error: 'O valor já guardado deve estar entre zero e o valor da meta.' }
    }
    goal = {
      title: cleanName(data.goal?.title) || 'Reserva de emergência',
      targetAmount,
      currentAmount,
    }
  }

  if (!income && fixedBills.length === 0 && debts.length === 0 && !goal) {
    return { ok: false, error: 'Informe pelo menos a renda, uma conta, uma dívida ou uma meta — ou pule o onboarding.' }
  }

  return { ok: true, value: { submissionId, income, fixedBills, debts, goal } }
}

function dateForMonthOffset(referenceDate: string, day: number, offset: number): string {
  const [year, month] = referenceDate.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1 + offset, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  const clampedDay = Math.min(day, lastDay)
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`
}

export function onboardingMarker(submissionId: string, itemKey: string): string {
  return `[onboarding:${submissionId}:${itemKey}]`
}

export function buildOnboardingPlan(value: NormalizedOnboarding, referenceDate: string): OnboardingPlan {
  const transactions: PlannedOnboardingTransaction[] = []
  const pushRecurring = (
    itemKey: string,
    kind: PlannedOnboardingTransaction['kind'],
    name: string,
    amount: number,
    day: number,
    type: 'INCOME' | 'EXPENSE',
  ) => {
    for (let offset = 0; offset < 12; offset += 1) {
      transactions.push({
        itemKey,
        occurrence: offset + 1,
        kind,
        name,
        description: name,
        amount,
        date: dateForMonthOffset(referenceDate, day, offset),
        type,
        isRecurring: true,
        isPaid: false,
        installments: null,
        notes: `Criado no onboarding ${onboardingMarker(value.submissionId, itemKey)}`,
      })
    }
  }

  if (value.income) {
    pushRecurring('income', 'income', 'Renda mensal', value.income.amount, value.income.day, 'INCOME')
  }
  value.fixedBills.forEach((bill, index) => {
    pushRecurring(`fixed-${index}`, 'fixed', bill.name, bill.amount, bill.day, 'EXPENSE')
  })
  value.debts.forEach((debt, index) => {
    const itemKey = `debt-${index}`
    if (debt.remainingInstallments && debt.remainingInstallments > 1) {
      for (let offset = 0; offset < debt.remainingInstallments; offset += 1) {
        transactions.push({
          itemKey,
          occurrence: offset + 1,
          kind: 'debt',
          name: debt.name,
          description: `${debt.name} (${offset + 1}/${debt.remainingInstallments})`,
          amount: debt.amount,
          date: dateForMonthOffset(referenceDate, debt.day, offset),
          type: 'EXPENSE',
          isRecurring: false,
          isPaid: false,
          installments: { current: offset + 1, total: debt.remainingInstallments },
          notes: `Criado no onboarding ${onboardingMarker(value.submissionId, itemKey)}`,
        })
      }
    } else {
      pushRecurring(itemKey, 'debt', debt.name, debt.amount, debt.day, 'EXPENSE')
    }
  })

  const fixedTotal = value.fixedBills.reduce((sum, bill) => sum + bill.amount, 0)
  const debtsMonthly = value.debts.reduce((sum, debt) => sum + debt.amount, 0)
  const incomeAmount = value.income?.amount ?? 0
  return {
    transactions,
    totals: {
      income: incomeAmount,
      fixedBills: Math.round(fixedTotal * 100) / 100,
      debtsMonthly: Math.round(debtsMonthly * 100) / 100,
      estimatedLeftover: Math.round((incomeAmount - fixedTotal - debtsMonthly) * 100) / 100,
    },
  }
}

/** Extrai as chaves de itens já criados a partir das notas existentes. */
export function existingOnboardingItemKeys(notes: Array<string | null | undefined>, submissionId: string): Set<string> {
  const keys = new Set<string>()
  const pattern = new RegExp(`\\[onboarding:${submissionId}:([a-z]+-\\d+|income)\\]`)
  for (const note of notes) {
    const match = note?.match(pattern)
    if (match) keys.add(match[1])
  }
  return keys
}

export function groupPlanByItem(transactions: PlannedOnboardingTransaction[]): Map<string, PlannedOnboardingTransaction[]> {
  const groups = new Map<string, PlannedOnboardingTransaction[]>()
  for (const transaction of transactions) {
    const group = groups.get(transaction.itemKey) ?? []
    group.push(transaction)
    groups.set(transaction.itemKey, group)
  }
  return groups
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Escolhe uma categoria existente (global ou do próprio usuário, já filtrada
 * pela consulta) sem inventar categorias novas.
 */
export function chooseOnboardingCategory(
  categories: Category[],
  kind: 'income' | 'fixed' | 'debt',
  name: string,
): string | null {
  const active = categories.filter(category => category.is_active !== false)
  if (active.length === 0) return null
  const sorted = [...active].sort((a, b) => Number(Boolean(a.user_id)) - Number(Boolean(b.user_id)))
  const haystack = (category: Category) =>
    normalizeText(`${category.id} ${category.slug ?? ''} ${category.label ?? ''} ${category.name ?? ''}`)
  const findBy = (terms: string[]) =>
    sorted.find(category => terms.some(term => haystack(category).includes(term)))?.id ?? null

  const normalizedName = normalizeText(name)
  if (kind === 'income') return findBy(['salario', 'renda', 'receita']) ?? findBy(['outros']) ?? sorted[0].id
  if (/aluguel|moradia|condominio|imovel/.test(normalizedName)) {
    return findBy(['moradia', 'aluguel', 'habitacao']) ?? findBy(['outros']) ?? sorted[0].id
  }
  if (/luz|energia|agua|internet|telefone|celular|gas/.test(normalizedName)) {
    return findBy(['contas', 'utilidades', 'servicos', 'moradia']) ?? findBy(['outros']) ?? sorted[0].id
  }
  if (kind === 'debt' || /cartao|fatura|emprestimo|financiamento|divida|parcela/.test(normalizedName)) {
    return findBy(['cartao', 'divida', 'financiamento', 'emprestimo']) ?? findBy(['outros']) ?? sorted[0].id
  }
  return findBy(['outros', 'despesas', 'contas']) ?? sorted[0].id
}

export interface OnboardingGateInput {
  pathname: string | null
  isAdmin: boolean
  hasActivePlan: boolean
  hasTransactions: boolean | null
  cookieUserId: string | null
  userId: string
}

/**
 * Gate conservador: só intercepta a entrada em /app, nunca a própria tela de
 * onboarding, e falha aberto (sem redirecionar) se a consulta de dados falhar.
 */
export function shouldRedirectToOnboarding(input: OnboardingGateInput): boolean {
  if (input.pathname !== '/app') return false
  if (input.isAdmin || !input.hasActivePlan) return false
  if (input.cookieUserId === input.userId) return false
  if (input.hasTransactions !== false) return false
  return true
}
