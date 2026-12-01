import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import CategoriesClient from './CategoriesClient'

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminCategoriesPage() {
  const supabase = await createClient()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  const adminClient = createSupabaseClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase.from('users').select('role').eq('id', user.id).single()
  if (userData?.role !== 'admin') redirect('/')

  const { data: categories } = await adminClient.from('categories').select('*').is('user_id', null).order('created_at', { ascending: true })

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-5xl mx-auto w-full">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">Gerenciar Categorias</h1>
        <p className="text-xs md:text-sm text-muted-foreground">
          Gerencie as categorias e subcategorias globais usadas em lançamentos e metas.
        </p>
      </div>
      <CategoriesClient initialCategories={categories || []} />
    </div>
  )
}
