import { queryOptions, useQuery } from '@tanstack/react-query'
import { getOverdueExpenses } from '@/app/actions/overdueExpensesQueries'

export const overdueExpensesOptions = queryOptions({
  queryKey: ['dashboardData', 'overdue-expenses'],
  queryFn: getOverdueExpenses,
  refetchOnWindowFocus: 'always',
  refetchInterval: 5 * 60 * 1000,
})

export function useOverdueExpenses() {
  return useQuery(overdueExpensesOptions)
}
