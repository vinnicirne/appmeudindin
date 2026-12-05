'use server'

import { getSaoPauloDateKey, overdueExpensesQuery } from '@/infrastructure/database/overdueExpensesQuery'
import { createClient } from '@/utils/supabase/server'

export async function getOverdueExpenses() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessão inválida')

  const today = getSaoPauloDateKey()
  const expenses: { id: string; date: string; description: string; amount: number }[] = []
  let lastId: string | undefined

  while (true) {
    let query = overdueExpensesQuery(supabase, today, 'id, date, description, title, amount')
      .eq('user_id', user.id)
      .order('id')
      .limit(500)
    if (lastId) query = query.gt('id', lastId)

    const { data, error } = await query
    if (error) throw new Error('Não foi possível carregar as contas vencidas')
    if (!data.length) break

    expenses.push(...data.map(({ id, date, description, title, amount }) => ({
      id,
      date,
      description: description || title || 'Conta sem descrição',
      amount,
    })))
    if (data.length < 500) break
    lastId = data[data.length - 1].id
  }

  return expenses.sort((a, b) => a.date.localeCompare(b.date))
}
