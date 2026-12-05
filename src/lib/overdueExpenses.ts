export const OVERDUE_EXPENSES_PATH = '/transactions/overdue'

export function overdueExpensesMessage(count: number) {
  return count === 1
    ? 'Você tem 1 conta vencida em aberto.'
    : `Você tem ${count} contas vencidas em aberto.`
}
