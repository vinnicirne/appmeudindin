export const SHORT_MONTHS_PT = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
  'jul', 'ago', 'set', 'out', 'nov', 'dez'
]

export const MONTH_NAMES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
]

export function parseDateParts(dateStr?: string): { year: number; month: number; day?: number } | null {
  if (!dateStr) return null
  const clean = dateStr.split('T')[0]
  const parts = clean.split('-')
  if (parts.length >= 2) {
    const year = parseInt(parts[0], 10)
    const month = parseInt(parts[1], 10) - 1
    if (!Number.isNaN(year) && month >= 0 && month <= 11) {
      return { year, month, day: parts[2] ? parseInt(parts[2], 10) : undefined }
    }
  }
  return null
}

export function formatDateBR(dateStr?: string): string {
  if (!dateStr) return ''
  const clean = dateStr.split('T')[0]
  const [y, m, d] = clean.split('-')
  if (y && m && d) return `${d}/${m}/${y}`
  return clean
}

export function dateKey(dateStr?: string): string {
  if (!dateStr) return ''
  return dateStr.split('T')[0]
}

export function formatNubankDate(dateStr?: string): string {
  if (!dateStr) return ''
  const clean = dateStr.split('T')[0]
  const parts = clean.split('-')
  if (parts.length < 3) return clean
  const year = parts[0]
  const monthIdx = parseInt(parts[1], 10) - 1
  const day = parseInt(parts[2], 10)
  const monthAbbr = SHORT_MONTHS_PT[monthIdx] || parts[1]
  return `${day} ${monthAbbr} ${year}`
}

export function getTodayKey(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getYesterdayKey(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function isTodayDate(dateStr?: string): boolean {
  return dateKey(dateStr) === getTodayKey()
}

export function isYesterdayDate(dateStr?: string): boolean {
  return dateKey(dateStr) === getYesterdayKey()
}

export interface DateGroup<T> {
  date: string
  formattedDate: string
  isToday: boolean
  isYesterday: boolean
  items: T[]
  totalIncome: number
  totalExpense: number
  liquid: number
}

export function groupTransactionsByDate<T extends { date: string; amount?: number; type?: 'INCOME' | 'EXPENSE' | string }>(
  transactions: T[],
  sortOrder: 'desc' | 'asc' = 'desc'
): DateGroup<T>[] {
  const groupsMap = new Map<string, T[]>()

  for (const t of transactions) {
    const key = dateKey(t.date)
    if (!key) continue
    const existing = groupsMap.get(key)
    if (existing) {
      existing.push(t)
    } else {
      groupsMap.set(key, [t])
    }
  }

  const sortedKeys = Array.from(groupsMap.keys()).sort((a, b) => {
    return sortOrder === 'desc' ? b.localeCompare(a) : a.localeCompare(b)
  })

  return sortedKeys.map(key => {
    const items = groupsMap.get(key) || []
    let totalIncome = 0
    let totalExpense = 0

    for (const item of items) {
      const val = Number(item.amount || 0)
      if (item.type === 'INCOME') totalIncome += val
      else totalExpense += val
    }

    return {
      date: key,
      formattedDate: formatNubankDate(key),
      isToday: isTodayDate(key),
      isYesterday: isYesterdayDate(key),
      items,
      totalIncome,
      totalExpense,
      liquid: totalIncome - totalExpense
    }
  })
}

