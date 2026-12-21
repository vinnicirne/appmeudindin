import { buildCategoryMap, type Category } from './categoryUtils'

export interface CategorySpendingTransaction {
  category_id: string | null
  type: string
  amount: number | string
}

export interface CategorySpendingItem {
  id: string
  label: string
  amount: number
  /** Fração do total de despesas do mês (0 a 1). */
  share: number
  color: string
  /** Fatia da pizza à qual a categoria pertence ('outros' quando agrupada). */
  sliceId: string
}

export interface CategorySpendingSlice {
  id: string
  label: string
  amount: number
  share: number
  color: string
}

export interface CategorySpending {
  total: number
  /** Todas as categorias, da maior para a menor. */
  items: CategorySpendingItem[]
  /** Fatias da pizza: categorias pequenas agrupadas em "Outros". */
  slices: CategorySpendingSlice[]
}

export const OTHERS_SLICE_ID = 'outros'
/** Categorias abaixo desta fração do total entram em "Outros" na pizza. */
export const SMALL_CATEGORY_SHARE = 0.03
/** Máximo de fatias individuais antes de agrupar o restante em "Outros". */
export const MAX_SLICES = 8

const PALETTE = [
  '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4',
  '#f97316', '#84cc16', '#f43f5e', '#6366f1', '#14b8a6', '#eab308',
]
const OTHERS_COLOR = '#9ca3af'

const TAILWIND_TO_HEX: Record<string, string> = {
  emerald: '#10b981', blue: '#3b82f6', purple: '#8b5cf6', green: '#22c55e',
  pink: '#ec4899', rose: '#f43f5e', indigo: '#6366f1', teal: '#14b8a6',
  orange: '#f97316', amber: '#f59e0b', red: '#ef4444', cyan: '#06b6d4', gray: '#6b7280',
}

function categoryColor(category: Category | undefined, rank: number): string {
  const raw = category?.color?.trim()
  if (raw && /^#[0-9a-fA-F]{3,8}$/.test(raw)) return raw
  if (raw) {
    const found = Object.keys(TAILWIND_TO_HEX).find(key => raw.includes(key))
    if (found) return TAILWIND_TO_HEX[found]
  }
  return PALETTE[rank % PALETTE.length]
}

/**
 * Agrega as despesas de um mês por categoria para o gráfico de pizza da
 * Saúde Financeira. Só considera lançamentos EXPENSE com valor positivo.
 */
export function buildCategorySpending(
  transactions: CategorySpendingTransaction[],
  categories: Category[],
): CategorySpending {
  const labels = buildCategoryMap(categories)
  const categoryByKey = new Map<string, Category>()
  for (const category of categories) {
    categoryByKey.set(category.id, category)
    if (category.slug) categoryByKey.set(category.slug, category)
  }

  const centsById = new Map<string, { id: string; label: string; cents: number; category?: Category }>()
  for (const transaction of transactions) {
    if (transaction.type !== 'EXPENSE') continue
    const cents = Math.round(Number(transaction.amount) * 100)
    if (!Number.isFinite(cents) || cents <= 0) continue
    const key = transaction.category_id || ''
    const category = categoryByKey.get(key)
    const id = category?.id ?? (key || 'sem-categoria')
    const label = labels[key] ?? (key ? key : 'Sem categoria')
    const entry = centsById.get(id) ?? { id, label, cents: 0, category }
    entry.cents += cents
    centsById.set(id, entry)
  }

  const ranked = [...centsById.values()]
    .sort((a, b) => b.cents - a.cents || a.label.localeCompare(b.label, 'pt-BR'))
  const totalCents = ranked.reduce((sum, entry) => sum + entry.cents, 0)
  if (!totalCents) return { total: 0, items: [], slices: [] }

  // Fatias individuais: as maiores, respeitando o teto e o tamanho mínimo.
  // Se sobrar uma única categoria pequena, ela continua individual para a
  // pizza não ganhar uma fatia "Outros" de um item só.
  let individualCount = ranked.findIndex(
    (entry, index) => index >= MAX_SLICES || entry.cents / totalCents < SMALL_CATEGORY_SHARE,
  )
  if (individualCount === -1) individualCount = ranked.length
  if (ranked.length - individualCount === 1) individualCount = ranked.length

  const items: CategorySpendingItem[] = ranked.map((entry, index) => ({
    id: entry.id,
    label: entry.label,
    amount: entry.cents / 100,
    share: entry.cents / totalCents,
    color: categoryColor(entry.category, index),
    sliceId: index < individualCount ? entry.id : OTHERS_SLICE_ID,
  }))

  const slices: CategorySpendingSlice[] = items
    .filter(item => item.sliceId !== OTHERS_SLICE_ID)
    .map(item => ({
      id: item.id,
      label: item.label,
      amount: item.amount,
      share: item.share,
      color: item.color,
    }))
  const grouped = items.filter(item => item.sliceId === OTHERS_SLICE_ID)
  if (grouped.length) {
    slices.push({
      id: OTHERS_SLICE_ID,
      label: 'Outros',
      amount: grouped.reduce((sum, item) => sum + item.amount, 0),
      share: grouped.reduce((sum, item) => sum + item.share, 0),
      color: OTHERS_COLOR,
    })
  }

  return { total: totalCents / 100, items, slices }
}

/** Valida um mês no formato YYYY-MM e garante que não é futuro. */
export function resolveSpendingMonth(value: string | undefined, currentMonth: string): string {
  if (!value || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return currentMonth
  return value > currentMonth ? currentMonth : value
}

/** Período (primeiro e último dia) de um mês YYYY-MM. */
export function spendingMonthPeriod(month: string) {
  const [year, monthNumber] = month.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  return { start: `${month}-01`, end: `${month}-${String(lastDay).padStart(2, '0')}` }
}

/** Últimos `count` meses (incluindo o atual), do mais recente ao mais antigo. */
export function recentSpendingMonths(currentMonth: string, count = 6): string[] {
  const [year, monthNumber] = currentMonth.split('-').map(Number)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, monthNumber - 1 - index, 1))
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
  })
}
