'use client'

import { useActionState, useId, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { savePersonalCategoryAction } from '@/app/actions/categoryActions'
import { categoriesQueryKey } from '@/hooks/useCategories'

const initialState = { status: 'idle' as const, message: '' }
const fieldClass = 'w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground'

export default function PersonalCategoryForm({ parentOptions, category, initialParentId, onCancel, onSaved }: {
  parentOptions: { id: string, label: string }[]
  category?: { id: string, label: string, parentId?: string | null, hasChildren: boolean }
  initialParentId?: string
  onCancel?: () => void
  onSaved?: (message: string) => void
}) {
  const queryClient = useQueryClient()
  const formId = useId()
  const [label, setLabel] = useState(category?.label ?? '')
  const [parentId, setParentId] = useState(category?.parentId ?? initialParentId ?? '')
  const [state, save, pending] = useActionState(async (previous: Parameters<typeof savePersonalCategoryAction>[0], formData: FormData) => {
    if (category) formData.set('categoryId', category.id)
    if (initialParentId) formData.set('parentId', initialParentId)
    const result = await savePersonalCategoryAction(previous, formData)
    if (result.status === 'success') {
      if (!category) {
        setLabel('')
        setParentId(initialParentId ?? '')
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: categoriesQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['dashboardData'] }),
      ])
      onSaved?.(result.message)
    }
    return result
  }, initialState)

  return (
    <form action={save} className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor={formId + "-name"} className="text-sm font-bold">Nome</label>
          <input id={formId + "-name"} name="label" value={label} onChange={event => setLabel(event.target.value)} required maxLength={60} className={fieldClass} placeholder="Ex. Oficina" />
        </div>
        <div className="space-y-1">
          <label htmlFor={formId + "-parent"} className="text-sm font-bold">Categoria principal</label>
          <select id={formId + "-parent"} name="parentId" disabled={pending || Boolean(initialParentId) || category?.hasChildren} value={parentId} onChange={event => setParentId(event.target.value)} className={fieldClass}>
            <option value="">Nenhuma · categoria principal</option>
            {parentOptions.filter(option => option.id !== category?.id).map(option => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">
          {pending ? 'Salvando…' : category ? 'Salvar alterações' : parentId ? 'Criar subcategoria' : 'Criar categoria'}
        </button>
        {onCancel && <button type="button" disabled={pending} onClick={onCancel} className="rounded-xl px-4 py-2.5 text-sm font-bold text-muted-foreground hover:bg-muted">Cancelar</button>}
      </div>
      {state.message && (
        <p role={state.status === 'error' ? 'alert' : 'status'} className={state.status === 'error' ? 'text-sm text-destructive' : 'text-sm text-foreground'}>
          {state.message}
        </p>
      )}
    </form>
  )
}
