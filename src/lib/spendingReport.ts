import { buildCategoryMap, type Category } from './categoryUtils'
import { dateKey, formatDateBR, SHORT_MONTHS_PT } from './dateUtils'

export interface ReportPeriod {
  start: string
  end: string
}

export interface ReportTransaction {
  id: string
  date: string
  description: string
  category_id: string | null
  type: 'INCOME' | 'EXPENSE'
  amount: number | string
  is_paid: boolean | null
}

export type ReportCategory = Category

export interface ReportFilters {
  type: 'ALL' | ReportTransaction['type']
  status: 'ALL' | 'PAID' | 'PENDING'
  category: string
  search: string
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const reportCalendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' })
export const formatReportMoney = (value: number) => brl.format(value)

export function currentReportPeriod(today = reportCalendar.format(new Date())): ReportPeriod {
  const [year, month] = today.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { start: `${today.slice(0, 7)}-01`, end: `${today.slice(0, 7)}-${lastDay}` }
}

export function isValidReportPeriod({ start, end }: ReportPeriod) {
  return [start, end].every(date => {
    if (date === '') return true
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) return false
    const parsed = new Date(`${date}T00:00:00Z`)
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
  }) && (!start || !end || start <= end)
}

export function describeReportPeriod({ start, end }: ReportPeriod) {
  if (start && end) return `${formatDateBR(start)} a ${formatDateBR(end)}`
  if (start) return `Desde ${formatDateBR(start)}`
  if (end) return `Até ${formatDateBR(end)}`
  return 'Todo o histórico'
}

export function reportStatus(transaction: ReportTransaction) {
  if (transaction.type === 'INCOME') return transaction.is_paid === true ? 'Recebido' : 'A receber'
  return transaction.is_paid === true ? 'Pago' : 'A pagar'
}

export function reportType(transaction: ReportTransaction) {
  return transaction.type === 'INCOME' ? 'Receita' : 'Despesa'
}

const withoutAccents = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function categorizeReportRows(transactions: ReportTransaction[], categories: ReportCategory[]) {
  const labels = buildCategoryMap(categories)
  const categoryById = new Map<string, { id: string; label: string }>()
  for (const category of categories) {
    const label = category.parent_id
      ? labels[category.id]
      : category.label || category.name || category.title || category.slug || category.id
    const entry = { id: category.id, label }
    categoryById.set(category.id, entry)
    if (category.slug) categoryById.set(category.slug, entry)
  }
  return transactions.map(transaction => {
    const id = transaction.category_id || ''
    return {
      ...transaction,
      category: categoryById.get(id) ?? { id: id || 'uncategorized', label: id || 'Sem categoria' },
    }
  })
}

export type ReportRow = ReturnType<typeof categorizeReportRows>[number]

type CategoryAmount = ReportRow['category'] & { cents: number }

function rankCategories(categories: Map<string, CategoryAmount>) {
  const ranked = [...categories.values()].sort((a, b) => b.cents - a.cents || a.label.localeCompare(b.label, 'pt-BR'))
  const total = ranked.reduce((sum, category) => sum + category.cents, 0)
  return ranked.map(({ cents, ...category }) => ({
    ...category,
    amount: cents / 100,
    share: total ? cents / total : 0,
  }))
}

export function summarizeReport(rows: ReportRow[], filters: ReportFilters, period: ReportPeriod) {
  const search = withoutAccents(filters.search.trim())
  const allResults = rows.filter(row =>
    (filters.type === 'ALL' || row.type === filters.type) &&
    (filters.status === 'ALL' || (filters.status === 'PAID') === (row.is_paid === true)) &&
    (!search || withoutAccents(`${row.description} ${row.category.label}`).includes(search)),
  )
  const results = allResults.filter(row => !filters.category || row.category.id === filters.category)
  const expensesByCategory = new Map<string, CategoryAmount>()
  const incomeByCategory = new Map<string, CategoryAmount>()

  let income = 0
  let expense = 0
  let receivedIncome = 0
  let paidExpense = 0
  for (const row of allResults) {
    const cents = Math.round(Number(row.amount) * 100)
    const totals = row.type === 'INCOME' ? incomeByCategory : expensesByCategory
    const category = totals.get(row.category.id) ?? { ...row.category, cents: 0 }
    category.cents += cents
    totals.set(category.id, category)
    if (filters.category && row.category.id !== filters.category) continue
    if (row.type === 'INCOME') {
      income += cents
      if (row.is_paid === true) receivedIncome += cents
    } else {
      expense += cents
      if (row.is_paid === true) paidExpense += cents
    }
  }

  const firstDate = period.start || dateKey(results.at(-1)?.date)
  const lastDate = period.end || dateKey(results[0]?.date)
  const dayMs = 86_400_000
  const daily = Boolean(firstDate && lastDate) &&
    Date.parse(lastDate) - Date.parse(firstDate) < 45 * dayMs
  const trend = new Map<string, { income: number; expense: number }>()
  for (const row of results) {
    const key = dateKey(row.date).slice(0, daily ? 10 : 7)
    const bucket = trend.get(key) ?? { income: 0, expense: 0 }
    bucket[row.type === 'INCOME' ? 'income' : 'expense'] += Math.round(Number(row.amount) * 100)
    trend.set(key, bucket)
  }
  if (daily && results.length) {
    for (let day = Date.parse(firstDate); day <= Date.parse(lastDate); day += dayMs) {
      const key = new Date(day).toISOString().slice(0, 10)
      if (!trend.has(key)) trend.set(key, { income: 0, expense: 0 })
    }
  }

  return {
    results,
    income: income / 100,
    expense: expense / 100,
    balance: (income - expense) / 100,
    receivedIncome: receivedIncome / 100,
    pendingIncome: (income - receivedIncome) / 100,
    paidExpense: paidExpense / 100,
    pendingExpense: (expense - paidExpense) / 100,
    settledBalance: (receivedIncome - paidExpense) / 100,
    rankedExpenses: rankCategories(expensesByCategory),
    rankedIncome: rankCategories(incomeByCategory),
    trend: [...trend].sort(([first], [second]) => first.localeCompare(second)).map(([key, bucket]) => ({
      key,
      label: daily ? formatDateBR(key).slice(0, 5) : `${SHORT_MONTHS_PT[Number(key.slice(5)) - 1]}/${key.slice(0, 4)}`,
      income: bucket.income / 100,
      expense: bucket.expense / 100,
    })),
  }
}

function quoteCsvText(value: string) {
  const safe = /^[\s\uFEFF]*[=+\-@\t\r\n]/u.test(value) ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

export function buildReportCsv(rows: ReportRow[]) {
  return [
    'Data;Descrição;Categoria;Tipo;Valor;Status',
    ...rows.map(row => [
      formatDateBR(row.date),
      quoteCsvText(row.description),
      quoteCsvText(row.category.label),
      reportType(row),
      Number(row.amount).toFixed(2).replace('.', ','),
      reportStatus(row),
    ].join(';')),
  ].join('\r\n')
}
