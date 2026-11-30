'use server'

import { createClient } from '@/utils/supabase/server'
import { isValidReportPeriod, type ReportCategory, type ReportPeriod, type ReportTransaction } from '@/lib/spendingReport'

export async function getSpendingReport(period: ReportPeriod) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessão inválida')
  if (!period || !isValidReportPeriod(period)) throw new Error('Período inválido')
  const userId = user.id

  async function loadTransactions() {
    const rows: ReportTransaction[] = []
    let cursor: ReportTransaction | undefined
    while (true) {
      let query = supabase.from('transactions')
        .select('id,date,description,title,category_id,type,amount,is_paid')
        .eq('user_id', userId)
        .in('type', ['INCOME', 'EXPENSE'])
        .order('date', { ascending: false })
        .order('id', { ascending: false })
        .limit(500)
      if (period.start) query = query.gte('date', `${period.start}T00:00:00Z`)
      if (period.end) query = query.lte('date', `${period.end}T23:59:59.999999Z`)
      if (cursor) query = query.or(`date.lt.${cursor.date},and(date.eq.${cursor.date},id.lt.${cursor.id})`)

      const { data, error } = await query.returns<(ReportTransaction & { title: string | null })[]>()
      if (error) throw error
      if (!data.length) return rows
      rows.push(...data.map(({ title, ...row }) => ({ ...row, description: row.description || title || '' })))
      cursor = data.at(-1)
    }
  }

  // Inclui categorias inativas para preservar os nomes em relatórios históricos.
  try {
    const [transactions, categories] = await Promise.all([
      loadTransactions(),
      supabase.from('categories').select('*').returns<ReportCategory[]>(),
    ])
    if (categories.error) throw categories.error
    return { transactions, categories: categories.data }
  } catch (error) {
    console.error('Falha ao consultar relatório financeiro', error)
    throw new Error('Não foi possível carregar seus lançamentos')
  }
}
