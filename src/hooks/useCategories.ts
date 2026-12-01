import { useQuery } from '@tanstack/react-query'
import { getCategoriesAction } from '@/app/actions/categoryActions'

export const categoriesQueryKey = ['categories'] as const

export function useCategories() {
  return useQuery({
    queryKey: categoriesQueryKey,
    queryFn: async () => {
      const categories = await getCategoriesAction()
      if (!categories) throw new Error('Não foi possível carregar as categorias.')
      return categories
    },
  })
}
