import { useQuery } from '@tanstack/react-query'
import { getCategoriesAction } from '@/app/actions/categoryActions'

export const categoriesQueryKey = ['categories'] as const

export function useCategories() {
  return useQuery({
    queryKey: categoriesQueryKey,
    retry: 1,
    queryFn: async () => {
      const catalog = await getCategoriesAction()
      if (!catalog) throw new Error('Não foi possível carregar as categorias.')
      return catalog
    },
  })
}
