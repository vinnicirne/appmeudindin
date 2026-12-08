import { buildCategoryMap, type Category } from './categoryUtils'
import { dateKey } from './dateUtils'

export interface DiagnosisTransaction {
  id: string
  date: string
  description: string
  category_id: string | null
  type: 'INCOME' | 'EXPENSE'
  amount: number | string
  is_paid: boolean | null
  is_recurring?: boolean | null
  installments?: { current: number; total: number } | null
}

export interface DiagnosisBudget {
  category_id: string
  amount: number | string
}

export interface DiagnosisGoal {
  title?: string | null
  target_amount: number | string
  current_amount: number | string
}

export interface DiagnosisVault {
  name?: string | null
  balance: number | string
}

export interface FinancialDiagnosisInput {
  transactions: DiagnosisTransaction[]
  categories?: Category[]
  budgets?: DiagnosisBudget[]
  goals?: DiagnosisGoal[]
  vaults?: DiagnosisVault[]
  /** Dia de referência no formato YYYY-MM-DD. O período analisado é o mês desse dia. */
  referenceDate?: string
}

export interface DiagnosisFactor {
  key: 'surplus' | 'commitment' | 'bills' | 'reserve' | 'goalsAndBudgets'
  label: string
  score: number
  maxScore: number
  explanation: string
}

export interface DiagnosisAction {
  title: string
  description: string
  href: string
}

export interface DiagnosisBill {
  id: string
  description: string
  date: string
  amount: number
  categoryLabel: string
  isInstallment: boolean
}

export interface FinancialDiagnosis {
  status: 'ready' | 'insufficient'
  missing: string[]
  period: { start: string; end: string; referenceDate: string }
  score: number | null
  band: string | null
  factors: DiagnosisFactor[]
  metrics: {
    income: number
    expenses: number
    surplus: number
    surplusRate: number | null
    committedPercent: number | null
    receivedIncome: number
    paidExpenses: number
    pendingIncome: number
    pendingExpenses: number
    settledBalance: number
    /** Recebido/pago + pendências do mês. É o resultado previsto do mês, não o saldo da conta. */
    projectedMonthEndBalance: number
  }
  topExpenses: Array<{
    categoryId: string
    label: string
    amount: number
    shareOfExpenses: number
    shareOfIncome: number | null
  }>
  overdue: DiagnosisBill[]
  overdueTotal: number
  upcoming: DiagnosisBill[]
  upcomingNext30DaysTotal: number
  futureCommitment: {
    totalAfterThisMonth: number
    installmentTotalAfterThisMonth: number
    installmentCountAfterThisMonth: number
    percentOfIncome: number | null
  }
  reserve: {
    vaultTotal: number
    monthsOfExpenses: number | null
  }
  goals: {
    current: number
    target: number
    progress: number | null
    count: number
  }
  budgets: {
    limit: number
    spentOnBudgetedCategories: number
    exceeded: Array<{ categoryId: string; label: string; limit: number; spent: number; excess: number }>
    count: number
  }
  actions: DiagnosisAction[]
}

const cents = (value: number | string | null | undefined) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0
}
const money = (valueInCents: number) => valueInCents / 100
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const round1 = (value: number) => Math.round(value * 10) / 10

function interpolate(value: number, points: Array<[number, number]>) {
  if (value <= points[0][0]) return points[0][1]
  for (let index = 1; index < points.length; index += 1) {
    const [x1, y1] = points[index]
    if (value <= x1) {
      const [x0, y0] = points[index - 1]
      return y0 + ((value - x0) / (x1 - x0)) * (y1 - y0)
    }
  }
  return points.at(-1)![1]
}

function addDays(date: string, days: number) {
  const parsed = new Date(`${date}T00:00:00Z`)
  parsed.setUTCDate(parsed.getUTCDate() + days)
  return parsed.toISOString().slice(0, 10)
}

function validReferenceDate(value?: string) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00Z`)
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value) return value
  }
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' }).format(new Date())
}

/**
 * Motor puro do diagnóstico. Pesos da nota (total 100):
 * sobra do mês 30, comprometimento da renda 25, contas em dia 20,
 * reserva em caixinhas 15 e metas/teto 10.
 * A nota descreve os registros existentes; não é previsão nem promessa de resultado.
 */
export function buildFinancialDiagnosis(input: FinancialDiagnosisInput): FinancialDiagnosis {
  const referenceDate = validReferenceDate(input.referenceDate)
  const [year, month] = referenceDate.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const period = {
    start: `${referenceDate.slice(0, 7)}-01`,
    end: `${referenceDate.slice(0, 7)}-${String(lastDay).padStart(2, '0')}`,
    referenceDate,
  }

  const categories = input.categories ?? []
  const labels = buildCategoryMap(categories)
  const canonicalCategory = new Map<string, { id: string; label: string }>()
  for (const category of categories) {
    const entry = { id: category.id, label: labels[category.id] || category.label || category.name || 'Sem categoria' }
    canonicalCategory.set(category.id, entry)
    if (category.slug) canonicalCategory.set(category.slug, entry)
  }
  const categoryOf = (transaction: DiagnosisTransaction) =>
    canonicalCategory.get(transaction.category_id || '') ?? {
      id: transaction.category_id || 'uncategorized',
      label: transaction.category_id || 'Sem categoria',
    }

  const normalized = input.transactions
    .map(transaction => ({ ...transaction, day: dateKey(transaction.date), valueCents: Math.abs(cents(transaction.amount)) }))
    .filter(transaction => transaction.day && transaction.valueCents > 0)
  const inMonth = normalized.filter(transaction => transaction.day >= period.start && transaction.day <= period.end)

  let incomeCents = 0
  let expensesCents = 0
  let receivedIncomeCents = 0
  let paidExpensesCents = 0
  const expensesByCategory = new Map<string, { id: string; label: string; cents: number }>()
  for (const transaction of inMonth) {
    if (transaction.type === 'INCOME') {
      incomeCents += transaction.valueCents
      if (transaction.is_paid === true) receivedIncomeCents += transaction.valueCents
    } else {
      expensesCents += transaction.valueCents
      if (transaction.is_paid === true) paidExpensesCents += transaction.valueCents
      const category = categoryOf(transaction)
      const current = expensesByCategory.get(category.id) ?? { ...category, cents: 0 }
      current.cents += transaction.valueCents
      expensesByCategory.set(category.id, current)
    }
  }

  const surplusCents = incomeCents - expensesCents
  const pendingIncomeCents = incomeCents - receivedIncomeCents
  const pendingExpensesCents = expensesCents - paidExpensesCents
  const settledBalanceCents = receivedIncomeCents - paidExpensesCents

  const pendingExpenses = normalized
    .filter(transaction => transaction.type === 'EXPENSE' && transaction.is_paid !== true)
    .sort((a, b) => a.day.localeCompare(b.day) || b.valueCents - a.valueCents)
  const toBill = (transaction: (typeof pendingExpenses)[number]): DiagnosisBill => ({
    id: transaction.id,
    description: transaction.description,
    date: transaction.day,
    amount: money(transaction.valueCents),
    categoryLabel: categoryOf(transaction).label,
    isInstallment: Boolean(transaction.installments && transaction.installments.total > 1),
  })
  const overdueTransactions = pendingExpenses.filter(transaction => transaction.day < referenceDate)
  const next30End = addDays(referenceDate, 30)
  const upcomingTransactions = pendingExpenses.filter(
    transaction => transaction.day >= referenceDate && transaction.day <= next30End,
  )
  const futureTransactions = pendingExpenses.filter(transaction => transaction.day > period.end)
  const futureInstallments = futureTransactions.filter(
    transaction => transaction.installments && transaction.installments.total > 1,
  )
  const overdueTotalCents = overdueTransactions.reduce((sum, transaction) => sum + transaction.valueCents, 0)
  const upcomingTotalCents = upcomingTransactions.reduce((sum, transaction) => sum + transaction.valueCents, 0)
  const futureTotalCents = futureTransactions.reduce((sum, transaction) => sum + transaction.valueCents, 0)
  const futureInstallmentCents = futureInstallments.reduce((sum, transaction) => sum + transaction.valueCents, 0)

  const vaultTotalCents = (input.vaults ?? []).reduce((sum, vault) => sum + cents(vault.balance), 0)
  const goals = input.goals ?? []
  const goalsCurrentCents = goals.reduce((sum, goal) => sum + Math.max(0, cents(goal.current_amount)), 0)
  const goalsTargetCents = goals.reduce((sum, goal) => sum + Math.max(0, cents(goal.target_amount)), 0)

  const budgets = (input.budgets ?? []).filter(budget => cents(budget.amount) > 0)
  const budgetLimitCents = budgets.reduce((sum, budget) => sum + cents(budget.amount), 0)
  let spentOnBudgetedCents = 0
  const exceeded = budgets.flatMap(budget => {
    const category = canonicalCategory.get(budget.category_id) ?? { id: budget.category_id, label: budget.category_id }
    const spentCents = expensesByCategory.get(category.id)?.cents ?? 0
    spentOnBudgetedCents += spentCents
    const limitCents = cents(budget.amount)
    return spentCents > limitCents
      ? [{
          categoryId: category.id,
          label: category.label,
          limit: money(limitCents),
          spent: money(spentCents),
          excess: money(spentCents - limitCents),
        }]
      : []
  }).sort((a, b) => b.excess - a.excess)

  const topExpenses = [...expensesByCategory.values()]
    .sort((a, b) => b.cents - a.cents || a.label.localeCompare(b.label, 'pt-BR'))
    .slice(0, 3)
    .map(category => ({
      categoryId: category.id,
      label: category.label,
      amount: money(category.cents),
      shareOfExpenses: expensesCents ? category.cents / expensesCents : 0,
      shareOfIncome: incomeCents ? category.cents / incomeCents : null,
    }))

  const missing: string[] = []
  if (!incomeCents) missing.push('uma renda registrada neste mês')
  if (!expensesCents) missing.push('as contas e despesas deste mês')
  const status = missing.length ? 'insufficient' : 'ready'

  const surplusRate = incomeCents ? surplusCents / incomeCents : null
  const committedRate = incomeCents ? expensesCents / incomeCents : null
  const reserveMonths = expensesCents && vaultTotalCents > 0 ? vaultTotalCents / expensesCents : vaultTotalCents > 0 ? null : 0
  const goalsProgress = goalsTargetCents ? goalsCurrentCents / goalsTargetCents : null

  let factors: DiagnosisFactor[] = []
  let score: number | null = null
  if (status === 'ready' && surplusRate !== null && committedRate !== null) {
    const surplusScore = interpolate(surplusRate, [[-0.2, 0], [-0.1, 7], [0, 15], [0.1, 24], [0.2, 30]])
    const commitmentScore = interpolate(committedRate, [[0.5, 25], [0.7, 20], [0.85, 14], [1, 7], [1.2, 0]])
    const overdueRate = overdueTotalCents / incomeCents
    let billsScore = !overdueTransactions.length ? 20 : overdueRate <= 0.05 ? 14 : overdueRate <= 0.15 ? 8 : 3
    if (overdueTransactions.length >= 5) billsScore = Math.min(billsScore, 5)
    const reserveScore = reserveMonths === null ? 15 : interpolate(reserveMonths, [[0, 0], [0.1, 3], [0.5, 6], [1, 10], [3, 15]])
    const budgetScore = !budgets.length
      ? 0
      : exceeded.length
        ? clamp(5 - exceeded.length * 2 - Math.min(2, exceeded.reduce((sum, item) => sum + item.excess, 0) / money(incomeCents) * 10), 0, 5)
        : 5
    const goalScore = !goals.length ? 0 : goalsProgress === null ? 1 : interpolate(goalsProgress, [[0, 1], [0.1, 2.5], [0.25, 4], [0.5, 5]])
    factors = [
      {
        key: 'surplus', label: 'Sobra do mês', score: round1(surplusScore), maxScore: 30,
        explanation: surplusCents >= 0
          ? `Sobram ${Math.round(surplusRate * 100)}% da renda registrada no mês.`
          : `As despesas passam a renda em ${Math.abs(Math.round(surplusRate * 100))}%.`,
      },
      {
        key: 'commitment', label: 'Renda comprometida', score: round1(commitmentScore), maxScore: 25,
        explanation: `${Math.round(committedRate * 100)}% da renda já está comprometida com despesas do mês.`,
      },
      {
        key: 'bills', label: 'Contas em dia', score: round1(billsScore), maxScore: 20,
        explanation: overdueTransactions.length
          ? `${overdueTransactions.length} conta(s) vencida(s) aguardando baixa ou pagamento.`
          : 'Nenhuma despesa vencida sem baixa nos registros.',
      },
      {
        key: 'reserve', label: 'Reserva em caixinhas', score: round1(reserveScore), maxScore: 15,
        explanation: vaultTotalCents > 0
          ? reserveMonths === null
            ? 'Há saldo guardado nas caixinhas.'
            : `A reserva cobre cerca de ${reserveMonths.toFixed(1).replace('.', ',')} mês(es) das despesas atuais.`
          : 'Nenhuma reserva registrada nas caixinhas.',
      },
      {
        key: 'goalsAndBudgets', label: 'Metas e teto de gastos', score: round1(budgetScore + goalScore), maxScore: 10,
        explanation: exceeded.length
          ? `${exceeded.length} teto(s) de categoria já foi(ram) ultrapassado(s).`
          : budgets.length || goals.length
            ? 'Teto e metas registrados entram neste fator.'
            : 'Sem teto de gastos ou meta registrada para acompanhar.',
      },
    ]
    score = Math.round(clamp(factors.reduce((sum, factor) => sum + factor.score, 0), 0, 100))
  }

  const actions: DiagnosisAction[] = []
  const addAction = (action: DiagnosisAction) => {
    if (actions.length < 3 && !actions.some(item => item.title === action.title)) actions.push(action)
  }
  if (!incomeCents) addAction({
    title: 'Registre sua renda do mês',
    description: 'Sem renda registrada, não dá para calcular comprometimento nem sobra com segurança.',
    href: '/add',
  })
  if (!expensesCents) addAction({
    title: 'Registre contas e despesas',
    description: 'Inclua contas fixas, parcelas e gastos do mês para o diagnóstico enxergar o quadro completo.',
    href: '/add',
  })
  if (overdueTransactions.length) addAction({
    title: 'Regularize as contas vencidas',
    description: `São ${overdueTransactions.length} pendência(s) vencida(s). Confira se já foram pagas e dê baixa, ou priorize o pagamento.`,
    href: '/transactions',
  })
  if (exceeded.length) addAction({
    title: `Segure ${exceeded[0].label} até virar o mês`,
    description: 'Essa categoria já passou do teto definido. Revise o limite ou pause novos gastos nela.',
    href: '/budgets',
  })
  if (status === 'ready' && surplusCents < 0) addAction({
    title: 'Feche o rombo do mês',
    description: topExpenses[0]
      ? `Comece por ${topExpenses[0].label}, sua maior categoria de despesa no período.`
      : 'Revise as maiores despesas e adie o que não for essencial.',
    href: '/transactions',
  })
  if (incomeCents && futureTotalCents / incomeCents >= 0.3) addAction({
    title: 'Evite novas parcelas por enquanto',
    description: 'Os compromissos depois deste mês já pesam em relação à renda registrada.',
    href: '/transactions',
  })
  if (upcomingTransactions.length && surplusCents >= 0 && upcomingTotalCents > Math.max(0, settledBalanceCents + pendingIncomeCents)) addAction({
    title: 'Confira os próximos vencimentos',
    description: 'As contas dos próximos 30 dias merecem conferência antes de novos gastos.',
    href: '/transactions',
  })
  if (status === 'ready' && vaultTotalCents <= 0 && surplusCents > 0) addAction({
    title: 'Guarde parte da sobra',
    description: 'Separe uma parte da sobra prevista em uma caixinha para começar a reserva.',
    href: '/vaults',
  })
  if (status === 'ready' && !budgets.length && topExpenses[0]) addAction({
    title: `Defina um teto para ${topExpenses[0].label}`,
    description: 'É sua maior categoria do mês; um teto ajuda a perceber o excesso antes do fechamento.',
    href: '/budgets',
  })
  if (status === 'ready' && !goals.length) addAction({
    title: 'Crie uma meta simples',
    description: 'Uma meta com valor e prazo transforma a sobra do mês em destino concreto.',
    href: '/planning',
  })
  addAction({
    title: 'Mantenha os lançamentos em dia',
    description: 'Registre entradas, contas e parcelas assim que surgirem para a nota continuar confiável.',
    href: '/add',
  })
  addAction({
    title: 'Veja o relatório detalhado',
    description: 'Use Relatórios para filtrar período, categoria e pendências.',
    href: '/reports',
  })
  addAction({
    title: 'Revise seu teto de gastos',
    description: 'Ajuste limites por categoria conforme sua renda e suas contas fixas.',
    href: '/budgets',
  })

  return {
    status,
    missing,
    period,
    score,
    band: score === null ? null : score >= 80 ? 'Organizado' : score >= 60 ? 'No caminho' : score >= 40 ? 'Apertado' : 'Crítico',
    factors,
    metrics: {
      income: money(incomeCents),
      expenses: money(expensesCents),
      surplus: money(surplusCents),
      surplusRate,
      committedPercent: committedRate === null ? null : committedRate * 100,
      receivedIncome: money(receivedIncomeCents),
      paidExpenses: money(paidExpensesCents),
      pendingIncome: money(pendingIncomeCents),
      pendingExpenses: money(pendingExpensesCents),
      settledBalance: money(settledBalanceCents),
      projectedMonthEndBalance: money(settledBalanceCents + pendingIncomeCents - pendingExpensesCents),
    },
    topExpenses,
    overdue: overdueTransactions.slice(0, 5).map(toBill),
    overdueTotal: money(overdueTotalCents),
    upcoming: upcomingTransactions.slice(0, 5).map(toBill),
    upcomingNext30DaysTotal: money(upcomingTotalCents),
    futureCommitment: {
      totalAfterThisMonth: money(futureTotalCents),
      installmentTotalAfterThisMonth: money(futureInstallmentCents),
      installmentCountAfterThisMonth: futureInstallments.length,
      percentOfIncome: incomeCents ? (futureTotalCents / incomeCents) * 100 : null,
    },
    reserve: {
      vaultTotal: money(vaultTotalCents),
      monthsOfExpenses: reserveMonths,
    },
    goals: {
      current: money(goalsCurrentCents),
      target: money(goalsTargetCents),
      progress: goalsProgress,
      count: goals.length,
    },
    budgets: {
      limit: money(budgetLimitCents),
      spentOnBudgetedCategories: money(spentOnBudgetedCents),
      exceeded,
      count: budgets.length,
    },
    actions,
  }
}
