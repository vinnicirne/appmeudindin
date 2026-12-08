import { queryOptions, useQuery } from '@tanstack/react-query'
import { getPendingItems } from '@/app/actions/pendingQueries'

export const pendingItemsOptions = queryOptions({
  queryKey: ['dashboardData', 'pending-items'],
  queryFn: getPendingItems,
  refetchOnWindowFocus: 'always',
})

export function usePendingItems() {
  return useQuery(pendingItemsOptions)
}
