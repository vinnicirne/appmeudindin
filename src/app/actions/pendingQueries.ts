'use server'

import { buildCategoryMap, type Category } from '@/lib/categoryUtils'
import {
  addPendingDays,
  getSaoPauloPendingDateKey,
  type PendingItem,
} from '@/lib/pendingItems'
import { createClient } from '@/utils/supabase/server'

const PAGE_SIZE = 500
const MAX_ITEMS = 2000

export async function getPendingItems(): Promise<PendingItem[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessão inválida')

  const referenceDate = getSaoPauloPendingDateKey()
  const windowEnd = addPendingDays(referenceDate, 30)
  const rows: Array<{
    id: string
    date: string
    description: string | null
    title: string | null
    category_id: string | null
    type: string
    amount: number | string
  }> = []

  while (rows.length < MAX_ITEMS) {
    const from = rows.length
    const to = Math.min(from + PAGE_SIZE, MAX_ITEMS) - 1
    const { data, error } = await supabase
      .from('transactions')
      .select('id, date, description, title, category_id, type, amount')
      .eq('user_id', user.id)
      .or('is_paid.is.null,is_paid.eq.false')
      .lt('date', `${addPendingDays(windowEnd, 1)}T00:00:00Z`)
      .order('date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to)

    if (error) throw new Error('Não foi possível carregar as pendências')
    if (!data.length) break
    rows.push(...data)
    if (data.length < PAGE_SIZE) break
  }

  const { data: categories } = await supabase.from('categories').select('*')
  const categoryLabels = buildCategoryMap((categories ?? []) as Category[])

  return rows
    .filter(row => row.type === 'INCOME' || row.type === 'EXPENSE')
    .map(row => ({
      id: row.id,
      date: row.date,
      description: row.description || row.title || 'Lançamento sem descrição',
      categoryLabel: row.category_id
        ? categoryLabels[row.category_id] || 'Sem categoria'
        : 'Sem categoria',
      type: row.type as PendingItem['type'],
      amount: Math.abs(Number(row.amount) || 0),
    }))
}
