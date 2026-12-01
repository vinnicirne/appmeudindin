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

  const { data: categories, error } = await supabase.from('categories').select('*').eq('is_active', true)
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

export async function createPersonalCategoryAction(
  _previousState: { status: 'idle' | 'error' | 'success', message: string },
  formData: FormData,
): Promise<typeof _previousState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { status: 'error', message: 'Entre na sua conta para criar categorias.' }

  const labelValue = formData.get('label')
  const parentValue = formData.get('parentId')
  const label = typeof labelValue === 'string' ? labelValue.trim() : ''
  const parentId = typeof parentValue === 'string' ? parentValue.trim() || null : null
  if (!label || label.length > 60) {
    return { status: 'error', message: 'Informe um nome com até 60 caracteres.' }
  }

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

  const { error } = await getAdminClient().from('categories').insert({
    id: crypto.randomUUID(),
    user_id: user.id,
    label,
    parent_id: parentId,
    icon: 'category',
    color: 'bg-gray-500',
    is_active: true,
  })

  if (isCategoryMigrationMissing(error)) return { status: 'error', message: migrationMessage }
  if (error?.code === '23505') return { status: 'error', message: 'Você já tem uma categoria com esse nome nesse grupo.' }
  if (error?.code === '23503') return { status: 'error', message: 'Selecione uma categoria principal disponível.' }
  if (error) return { status: 'error', message: 'Não foi possível salvar a categoria. Tente novamente.' }

  return { status: 'success', message: parentId ? 'Subcategoria criada.' : 'Categoria criada.' }
}
