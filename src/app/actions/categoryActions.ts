'use server'

import { createClient } from '../../utils/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import type { Category } from '@/lib/categoryUtils'

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  })
}

type CategoryInput = { label: string, icon: string, color: string, parent_id: string | null }

function categoryWriteError(error: { code: string, message: string }) {
  if (error.code === '23503' && error.message.includes('categories_root_parent_fkey')) {
    return { error: 'Selecione uma categoria principal válida. Categorias com subcategorias precisam continuar como principais.' }
  }
  if (error.code === '23505') return { error: 'Já existe uma categoria com esse nome nesse grupo.' }
  return { error: error.message }
}

export async function createCategoryAction(data: CategoryInput) {
  const supabase = await createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData?.user) return { error: 'Não autorizado' }
  
  const { data: dbUser } = await supabase.from('users').select('role').eq('id', userData.user.id).single()
  if (dbUser?.role !== 'admin') return { error: 'Acesso negado' }

  const label = data.label.trim()
  const slug = label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (!slug) return { error: 'Informe um nome com letras ou números.' }

  const parentId = data.parent_id || null
  const id = parentId ? `subcategoria-${crypto.randomUUID()}` : slug
  const adminClient = getAdminClient()
  const { error } = await adminClient.from('categories').insert({
    id, label, icon: data.icon, color: data.color, parent_id: parentId,
  })
  if (error) return categoryWriteError(error)
  
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateCategoryAction(id: string, data: CategoryInput) {
  const supabase = await createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData?.user) return { error: 'Não autorizado' }
  
  const { data: dbUser } = await supabase.from('users').select('role').eq('id', userData.user.id).single()
  if (dbUser?.role !== 'admin') return { error: 'Acesso negado' }

  const label = data.label.trim()
  if (!label) return { error: 'Informe o nome da categoria.' }
  if (id === data.parent_id) return { error: 'Selecione outra categoria principal.' }

  const adminClient = getAdminClient()
  const { error } = await adminClient.from('categories').update({
    label, icon: data.icon, color: data.color, parent_id: data.parent_id || null,
  }).eq('id', id).is('user_id', null)
  if (error) return categoryWriteError(error)

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteCategoryAction(id: string) {
  const supabase = await createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData?.user) return { error: 'Não autorizado' }

  const { data: dbUser } = await supabase.from('users').select('role').eq('id', userData.user.id).single()
  if (dbUser?.role !== 'admin') return { error: 'Acesso negado' }

  const adminClient = getAdminClient()
  
  // Verificar se há transações usando a categoria
  const { count } = await adminClient.from('transactions').select('*', { count: 'exact', head: true }).eq('category_id', id)
  if (count && count > 0) {
    return { error: 'Não é possível excluir: existem transações usando esta categoria.' }
  }

  const { error } = await adminClient.from('categories').delete().eq('id', id).is('user_id', null)
  if (error?.code === '23503' && error.message.includes('categories_root_parent_fkey')) {
    return { error: 'Mova ou exclua as subcategorias antes de excluir esta categoria.' }
  }
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

const migrationMessage = 'O cadastro de categorias pessoais depende de uma atualização do banco de dados.'

function isCategoryMigrationMissing(error: { code: string, message: string } | null) {
  return !!error
    && ['42703', 'PGRST204'].includes(error.code)
    && /\b(parent_id|user_id)\b/.test(error.message)
}

export async function getCategoriesAction(): Promise<{ categories: Category[], requiresMigration: boolean } | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: categories, error } = await supabase.from('categories').select('*').order('label').order('id')
  if (error || !categories) return null

  if (categories.length > 0) {
    const first = categories[0]
    return { categories, requiresMigration: !('parent_id' in first && 'user_id' in first) }
  }

  const { error: schemaError } = await supabase.from('categories').select('parent_id,user_id').limit(0)
  const requiresMigration = isCategoryMigrationMissing(schemaError)
  if (schemaError && !requiresMigration) return null
  return { categories, requiresMigration }
}

export async function savePersonalCategoryAction(
  _previousState: { status: 'idle' | 'error' | 'success', message: string },
  formData: FormData,
): Promise<typeof _previousState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { status: 'error', message: 'Entre na sua conta para salvar categorias.' }

  const idValue = formData.get('categoryId')
  const id = typeof idValue === 'string' ? idValue.trim() : ''
  const labelValue = formData.get('label')
  const parentValue = formData.get('parentId')
  const label = typeof labelValue === 'string' ? labelValue.trim() : ''
  const parentId = typeof parentValue === 'string' ? parentValue.trim() || null : null
  if (!label || label.length > 60) {
    return { status: 'error', message: 'Informe um nome com até 60 caracteres.' }
  }

  if (id && id === parentId) return { status: 'error', message: 'Selecione outra categoria principal.' }

  if (parentId) {
    const { data: parent, error } = await supabase.from('categories')
      .select('id')
      .eq('id', parentId)
      .eq('is_active', true)
      .is('parent_id', null)
      .maybeSingle()
    if (isCategoryMigrationMissing(error)) return { status: 'error', message: migrationMessage }
    if (error) return { status: 'error', message: 'Não foi possível verificar a categoria principal. Tente novamente.' }
    if (!parent) return { status: 'error', message: 'Selecione uma categoria principal disponível.' }
  }

  const admin = getAdminClient()
  const fields = { label, parent_id: parentId }
  if (id) {
    const { data: updated, error } = await admin.from('categories').update(fields)
      .eq('id', id).eq('user_id', user.id).eq('is_active', true).select('id').maybeSingle()
    if (error) return personalCategoryWriteError(error)
    if (!updated) return { status: 'error', message: 'Categoria pessoal não encontrada.' }
    return { status: 'success', message: 'Categoria atualizada.' }
  }

  const { error } = await admin.from('categories').insert({
    ...fields, id: crypto.randomUUID(), user_id: user.id, icon: 'category', color: 'bg-gray-500', is_active: true,
  })
  if (error?.code === '23505') {
    let matching = admin.from('categories').select('id,label').eq('user_id', user.id).eq('is_active', false)
    matching = parentId ? matching.eq('parent_id', parentId) : matching.is('parent_id', null)
    const { data: archived, error: lookupError } = await matching
    if (lookupError) return personalCategoryWriteError(lookupError)
    const previous = archived.find(category => category.label.trim().toLowerCase() === label.toLowerCase())
    if (previous) {
      const { data: restored, error: restoreError } = await admin.from('categories')
        .update({ label, is_active: true }).eq('id', previous.id).eq('user_id', user.id)
        .eq('is_active', false).select('id').maybeSingle()
      if (restoreError) return personalCategoryWriteError(restoreError)
      if (restored) return { status: 'success', message: 'Categoria restaurada.' }
    }
  }
  if (error) return personalCategoryWriteError(error)
  return { status: 'success', message: parentId ? 'Subcategoria criada.' : 'Categoria criada.' }
}

function personalCategoryWriteError(error: { code: string, message: string }) {
  const result = (message: string) => ({ status: 'error' as const, message })
  if (isCategoryMigrationMissing(error)) return result(migrationMessage)
  if (error.code === '23505') return result('Você já tem uma categoria com esse nome nesse grupo.')
  if (error.code === '23503' && error.message.includes('categories_root_parent_fkey')) {
    return result('Categorias com subcategorias precisam continuar como principais.')
  }
  if (error.code === '23503') return result('Selecione uma categoria principal disponível.')
  return result('Não foi possível salvar a categoria. Tente novamente.')
}

export async function deletePersonalCategoryAction(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Entre na sua conta para excluir categorias.' }
  if (typeof id !== 'string' || !id) return { error: 'Categoria pessoal não encontrada.' }

  const { data: category, error } = await supabase.from('categories')
    .select('id').eq('id', id).eq('user_id', user.id).eq('is_active', true).maybeSingle()
  if (error) return { error: 'Não foi possível verificar a categoria.' }
  if (!category) return { error: 'Categoria pessoal não encontrada.' }

  const { data: children, error: childrenError } = await supabase.from('categories')
    .select('id').eq('parent_id', id).eq('is_active', true).limit(1)
  if (childrenError) return { error: 'Não foi possível verificar as subcategorias.' }
  if (children.length > 0) return { error: 'Mova ou exclua as subcategorias antes de excluir esta categoria.' }

  // Keep the category ID and label available for historical records.
  const { data: archived, error: archiveError } = await getAdminClient().from('categories')
    .update({ is_active: false }).eq('id', id).eq('user_id', user.id).eq('is_active', true)
    .select('id').maybeSingle()
  if (archiveError) return { error: 'Não foi possível excluir a categoria. Tente novamente.' }
  if (!archived) return { error: 'Categoria pessoal não encontrada.' }
  return { success: true }
}
