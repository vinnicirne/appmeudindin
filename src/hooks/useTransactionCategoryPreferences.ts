import { useQuery } from '@tanstack/react-query'
import { getTransactionCategoryPreferences } from '@/app/actions/transactionCategoryPreferencesActions'

export const transactionCategoryPreferencesKey = ['transactionCategoryPreferences'] as const

export function useTransactionCategoryPreferences() {
  return useQuery({
    queryKey: transactionCategoryPreferencesKey,
    queryFn: getTransactionCategoryPreferences,
    retry: 1,
  })
}
