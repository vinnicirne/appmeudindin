'use client'

import { useActionState, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { createPersonalCategoryAction } from '@/app/actions/categoryActions'
import { categoriesQueryKey } from '@/hooks/useCategories'

const initialState = { status: 'idle' as const, message: '' }
const fieldClass = 'w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground'

export default function PersonalCategoryForm({ parentOptions }: {
  parentOptions: { id: string, label: string }[]
}) {
  const queryClient = useQueryClient()
  const [label, setLabel] = useState('')
  const [parentId, setParentId] = useState('')
  const [state, save, pending] = useActionState(async (previous: Parameters<typeof createPersonalCategoryAction>[0], formData: FormData) => {
    const result = await createPersonalCategoryAction(previous, formData)
    if (result.status === 'success') {
      setLabel('')
      setParentId('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: categoriesQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['dashboardData'] }),
      ])
    }
    return result
  }, initialState)

  return (
    <form action={save} className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="personal-category-name" className="text-sm font-bold">Nome</label>
          <input id="personal-category-name" name="label" value={label} onChange={event => setLabel(event.target.value)} required maxLength={60} className={fieldClass} placeholder="Ex. Oficina" />
        </div>
        <div className="space-y-1">
          <label htmlFor="personal-category-parent" className="text-sm font-bold">Categoria principal</label>
          <select id="personal-category-parent" name="parentId" value={parentId} onChange={event => setParentId(event.target.value)} className={fieldClass}>
            <option value="">Nenhuma · criar categoria principal</option>
            {parentOptions.map(category => (
              <option key={category.id} value={category.id}>{category.label}</option>
            ))}
          </select>
        </div>
      </div>
      <button type="submit" disabled={pending} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">
        {pending ? 'Salvando…' : parentId ? 'Criar subcategoria' : 'Criar categoria'}
      </button>
      {state.message && (
        <p role={state.status === 'error' ? 'alert' : 'status'} className={state.status === 'error' ? 'text-sm text-destructive' : 'text-sm text-foreground'}>
          {state.message}
        </p>
      )}
    </form>
  )
}
