export interface Category {
  id: string
  is_active?: boolean | null
  parent_id?: string | null
  user_id?: string | null
  slug?: string | null
  label?: string | null
  name?: string | null
  title?: string | null
  color?: string | null
  icon?: string | null
}

export function isActiveCategory(category: Category) {
  return category.is_active === true || category.is_active === undefined
}

function categoryLabel(category: Category) {
  return category.label || category.name || category.title || category.slug || 'Sem categoria'
}

export function buildCategoryMap(dbCategories: Category[]): Record<string, string> {
  const categoriesById = new Map(dbCategories.map(category => [category.id, category]))
  const map: Record<string, string> = Object.create(null)
  for (const cat of dbCategories) {
    const parent = cat.parent_id ? categoriesById.get(cat.parent_id) : undefined
    const label = parent ? `${categoryLabel(parent)} › ${categoryLabel(cat)}` : categoryLabel(cat)
    if (cat.id) map[cat.id] = label
    if (cat.slug) map[cat.slug] = label
  }
  return map
}

export function buildCategoryOptions(categories: Category[]) {
  const labels = buildCategoryMap(categories)
  const childrenByParent = new Map<string, Category[]>()
  for (const category of categories) {
    if (!category.parent_id) continue
    const children = childrenByParent.get(category.parent_id) ?? []
    children.push(category)
    childrenByParent.set(category.parent_id, children)
  }

  const ids = new Set(categories.map(category => category.id))
  return categories
    .filter(category => !category.parent_id || !ids.has(category.parent_id))
    .flatMap(category => [category, ...(childrenByParent.get(category.id) ?? [])])
    .filter(isActiveCategory)
    .map(category => ({ id: category.id, label: labels[category.id] }))
}

export type CategoryOption = { id: string, label: string }

export function buildCategoryOptionGroups(categories: Category[], options: CategoryOption[]) {
  const categoriesById = new Map(categories.map(category => [category.id, category]))
  const groups = new Map<string, { id: string, label: string, option?: CategoryOption, children: CategoryOption[] }>()

  for (const option of options) {
    const category = categoriesById.get(option.id)
    const parent = category?.parent_id ? categoriesById.get(category.parent_id) : undefined
    const id = parent?.id ?? option.id
    const group = groups.get(id) ?? { id, label: parent ? categoryLabel(parent) : option.label, children: [] }

    if (parent && category) group.children.push({ id: option.id, label: categoryLabel(category) })
    else group.option = option
    groups.set(id, group)
  }

  return Array.from(groups.values())
}

export function buildCategoryColorsMap(dbCategories: Category[]): Record<string, string> {
  const map: Record<string, string> = {}
  for (const cat of dbCategories) {
    const color = cat.color || 'bg-gray-400'
    if (cat.id) map[cat.id] = color
    if (cat.slug) map[cat.slug] = color
  }
  return map
}
