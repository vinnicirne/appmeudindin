'use client'

import Link from 'next/link'
import { useCategories } from '@/hooks/useCategories'
import { buildCategoryOptions } from '@/lib/categoryUtils'
import PersonalCategoryForm from './PersonalCategoryForm'

export default function CategoriesPage() {
  const { data: categories, isError, refetch } = useCategories()

  if (!categories) {
    return (
      <main className="mx-auto w-full max-w-2xl p-6">
        <h1 className="text-2xl font-black text-foreground">Minhas categorias</h1>
        {isError ? (
          <div className="mt-3 space-y-2">
            <p role="alert" className="text-sm text-muted-foreground">Não foi possível carregar as categorias.</p>
            <button type="button" onClick={() => refetch()} className="text-sm font-bold text-primary">Tentar novamente</button>
          </div>
        ) : (
          <p role="status" className="mt-3 text-sm text-muted-foreground">Carregando categorias…</p>
        )}
      </main>
    )
  }

  const options = buildCategoryOptions(categories)
  const mainIds = new Set(categories.filter(category => !category.parent_id).map(category => category.id))
  const personalIds = new Set(categories.filter(category => category.user_id).map(category => category.id))
  const personal = options.filter(category => personalIds.has(category.id))

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-foreground">Minhas categorias</h1>
        <Link href="/add" className="text-sm font-bold text-primary hover:underline">Novo lançamento</Link>
      </header>

      <PersonalCategoryForm parentOptions={options.filter(category => mainIds.has(category.id))} />

      <section className="space-y-3" aria-labelledby="personal-categories-heading">
        <h2 id="personal-categories-heading" className="text-base font-bold text-foreground">Categorias criadas</h2>
        {personal.length === 0 ? (
          <p className="text-sm text-muted-foreground">Você ainda não criou categorias ou subcategorias.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {personal.map(category => (
              <li key={category.id} className="px-4 py-3 text-sm font-medium text-card-foreground">{category.label}</li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
