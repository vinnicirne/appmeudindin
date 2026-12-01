'use server'

import { createClient } from '@/utils/supabase/server'

const preferencesTable = 'transaction_category_preferences'

// Category IDs have no colon. The prefix distinguishes a saved selection from a legacy exclusion list.
const selectedCategoriesVersion = 'selected-category-ids:v1'

function isMissingPreferencesTable(code: string) {
  return code === '42P01' || code === 'PGRST205'
}

export async function getTransactionCategoryPreferences(): Promise<string[] | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Entre na sua conta para carregar as preferências.')

  const { data, error } = await supabase.from(preferencesTable)
    .select('hidden_category_ids')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error && isMissingPreferencesTable(error.code)) return null
  if (error) throw new Error('Não foi possível carregar as preferências.')
  if (!data) return []

  const [version, ...ids] = data.hidden_category_ids as string[]
  if (version === selectedCategoriesVersion) return ids

  const { data: categories, error: categoriesError } = await supabase.from('categories')
    .select('id')
    .eq('is_active', true)

  if (categoriesError) throw new Error('Não foi possível carregar as preferências.')
  const hidden = new Set<string>(data.hidden_category_ids)
  return categories.filter(category => !hidden.has(category.id)).map(category => category.id)
}

export async function saveTransactionCategoryPreferences(selectedIds: string[]) {
  if (!Array.isArray(selectedIds) || selectedIds.length > 1000 || selectedIds.some(id => typeof id !== 'string' || !id || id === selectedCategoriesVersion)) {
    return { error: 'A seleção de categorias é inválida.' }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Entre na sua conta para salvar as preferências.' }

  const { error } = await supabase.from(preferencesTable).upsert({
    user_id: user.id,
    hidden_category_ids: [selectedCategoriesVersion, ...new Set(selectedIds)],
  })

  if (error && isMissingPreferencesTable(error.code)) {
    return { error: 'A seleção de categorias depende de uma atualização do banco de dados.' }
  }
  if (error) return { error: 'Não foi possível salvar as preferências. Tente novamente.' }
  return { success: true }
}
