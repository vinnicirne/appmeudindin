'use client'

import Link from 'next/link'
import { useCategories } from '@/hooks/useCategories'
import { buildCategoryOptions } from '@/lib/categoryUtils'
import PersonalCategoryForm from './PersonalCategoryForm'
import TransactionCategoryPreferences from './TransactionCategoryPreferences'

export default function CategoriesPage() {
  const { data: catalog, isError, isFetching, refetch } = useCategories()

  if (!catalog) {
    return (
      <main className="mx-auto w-full max-w-2xl p-6">
        <h1 className="text-2xl font-black text-foreground">Minhas categorias</h1>
        {isError ? (
          <div className="mt-3 space-y-2">
            <p role="alert" className="text-sm text-muted-foreground">Não foi possível carregar as categorias.</p>
            <button type="button" disabled={isFetching} onClick={() => refetch()} className="text-sm font-bold text-primary disabled:opacity-50">{isFetching ? 'Tentando novamente…' : 'Tentar novamente'}</button>
          </div>
        ) : (
          <p role="status" className="mt-3 text-sm text-muted-foreground">{isFetching ? 'Carregando categorias…' : 'Aguardando conexão para carregar categorias…'}</p>
        )}
      </main>
    )
  }

  const { categories, requiresMigration } = catalog
  const options = buildCategoryOptions(categories)
  const mainIds = new Set(categories.filter(category => !category.parent_id).map(category => category.id))
  const parents = options.filter(category => mainIds.has(category.id))
  const categoriesById = new Map(categories.map(category => [category.id, category]))
  const categoryIdsWithChildren = new Set(categories.map(category => category.parent_id))
  const preferenceOptions = options.map(option => {
    const category = categoriesById.get(option.id)
    return {
      ...option,
      name: category?.label || category?.name || category?.title || option.label,
      personal: Boolean(category?.user_id),
      parentId: category?.parent_id,
      hasChildren: categoryIdsWithChildren.has(option.id),
    }
  })

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-foreground">Minhas categorias</h1>
        <Link href="/add" className="text-sm font-bold text-primary hover:underline">Novo lançamento</Link>
      </header>

      {requiresMigration ? (
        <div id="criar-categoria" className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm text-foreground">
          <p role="alert">O cadastro de categorias pessoais depende de uma atualização do banco de dados.</p>
          <button type="button" disabled={isFetching} onClick={() => refetch()} className="font-bold text-primary hover:underline disabled:opacity-50">
            {isFetching ? 'Verificando…' : 'Verificar novamente'}
          </button>
        </div>
      ) : (
        <div id="criar-categoria">
          <PersonalCategoryForm parentOptions={parents} />
        </div>
      )}

      <TransactionCategoryPreferences options={preferenceOptions} parentOptions={parents} canManage={!requiresMigration} />
    </main>
  )
}
