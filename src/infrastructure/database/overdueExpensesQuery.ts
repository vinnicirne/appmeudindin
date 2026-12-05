import type { SupabaseClient } from '@supabase/supabase-js'

const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
})

export function getSaoPauloDateKey(now = new Date()) {
  return calendar.format(now)
}

export function overdueExpensesQuery<Columns extends string>(
  supabase: SupabaseClient,
  today: string,
  columns: Columns,
) {
  // A data de calendário do lançamento é armazenada em UTC.
  return supabase.from('transactions').select(columns)
    .eq('type', 'EXPENSE')
    .or('is_paid.is.null,is_paid.eq.false')
    .lt('date', `${today}T00:00:00Z`)
}
