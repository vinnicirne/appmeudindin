export const PENDING_ITEMS_PATH = '/pendencias'

export type PendingItemType = 'INCOME' | 'EXPENSE'
export type PendingGroupKey = 'overdue' | 'today' | 'week' | 'upcoming'

export interface PendingItem {
  id: string
  date: string
  description: string
  categoryLabel: string
  type: PendingItemType
  amount: number
}

export interface PendingGroup {
  key: PendingGroupKey
  label: string
  description: string
  items: PendingItem[]
  payableTotal: number
  receivableTotal: number
  total: number
}

export interface PendingItemsSummary {
  referenceDate: string
  groups: PendingGroup[]
  payableTotal: number
  receivableTotal: number
  total: number
  count: number
}

const saoPauloCalendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
})

export function getSaoPauloPendingDateKey(now = new Date()) {
  return saoPauloCalendar.format(now)
}

function validDateKey(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    ? value
    : null
}

export function addPendingDays(dateKey: string, days: number) {
  const parsed = new Date(`${dateKey}T00:00:00Z`)
  parsed.setUTCDate(parsed.getUTCDate() + days)
  return parsed.toISOString().slice(0, 10)
}

function itemDateKey(date: string) {
  // A data de calendário do lançamento é armazenada em UTC (ver overdueExpensesQuery).
  return validDateKey(date.slice(0, 10))
}

function cents(amount: number) {
  return Number.isFinite(amount) ? Math.round(Math.abs(amount) * 100) : 0
}

/**
 * Agrupa pendências pela data de calendário em America/Sao_Paulo.
 * Janelas: atrasadas (< hoje), hoje, próximos 7 dias e de 8 a 30 dias.
 * Itens depois de 30 dias ficam fora da central.
 */
export function groupPendingItems(
  items: PendingItem[],
  reference: string | Date = new Date(),
): PendingItemsSummary {
  const referenceDate = typeof reference === 'string'
    ? validDateKey(reference) ?? getSaoPauloPendingDateKey()
    : getSaoPauloPendingDateKey(reference)
  const weekEnd = addPendingDays(referenceDate, 7)
  const upcomingEnd = addPendingDays(referenceDate, 30)

  const definitions: Array<Pick<PendingGroup, 'key' | 'label' | 'description'>> = [
    { key: 'overdue', label: 'Atrasadas', description: 'Vencimento anterior a hoje' },
    { key: 'today', label: 'Hoje', description: 'Vence hoje' },
    { key: 'week', label: 'Esta semana', description: 'Nos próximos 7 dias' },
    { key: 'upcoming', label: 'Próximas', description: 'De 8 a 30 dias' },
  ]
  const grouped = new Map<PendingGroupKey, PendingItem[]>(
    definitions.map(definition => [definition.key, []]),
  )

  const sorted = [...items]
    .filter(item => itemDateKey(item.date) !== null)
    .sort((a, b) => {
      const dateOrder = itemDateKey(a.date)!.localeCompare(itemDateKey(b.date)!)
      if (dateOrder) return dateOrder
      const descriptionOrder = a.description.localeCompare(b.description, 'pt-BR')
      return descriptionOrder || a.id.localeCompare(b.id)
    })

  for (const item of sorted) {
    const date = itemDateKey(item.date)!
    if (date > upcomingEnd) continue
    const key: PendingGroupKey = date < referenceDate
      ? 'overdue'
      : date === referenceDate
        ? 'today'
        : date <= weekEnd
          ? 'week'
          : 'upcoming'
    grouped.get(key)!.push(item)
  }

  let payableCents = 0
  let receivableCents = 0
  let count = 0
  const groups = definitions.map(definition => {
    const groupItems = grouped.get(definition.key)!
    let groupPayableCents = 0
    let groupReceivableCents = 0
    for (const item of groupItems) {
      if (item.type === 'INCOME') groupReceivableCents += cents(item.amount)
      else groupPayableCents += cents(item.amount)
    }
    payableCents += groupPayableCents
    receivableCents += groupReceivableCents
    count += groupItems.length
    return {
      ...definition,
      items: groupItems,
      payableTotal: groupPayableCents / 100,
      receivableTotal: groupReceivableCents / 100,
      total: (groupPayableCents + groupReceivableCents) / 100,
    }
  })

  return {
    referenceDate,
    groups,
    payableTotal: payableCents / 100,
    receivableTotal: receivableCents / 100,
    total: (payableCents + receivableCents) / 100,
    count,
  }
}
