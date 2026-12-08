export const selectedCategoriesVersion = 'selected-category-ids:v1'

export function resolveTransactionCategoryPreferences(
  savedIds: string[] | null,
  activeCategoryIds: string[],
) {
  // Sem linha salva, a conta ainda não escolheu: começa com todas as ativas.
  if (savedIds === null) return [...activeCategoryIds]

  const [version, ...selectedIds] = savedIds
  if (version === selectedCategoriesVersion) return selectedIds

  // Formato legado: a lista guardava categorias ocultas.
  const hidden = new Set(savedIds)
  return activeCategoryIds.filter((id) => !hidden.has(id))
}
