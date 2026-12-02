'use client'

import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { deletePersonalCategoryAction } from '@/app/actions/categoryActions'
import { saveTransactionCategoryPreferences } from '@/app/actions/transactionCategoryPreferencesActions'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { categoriesQueryKey } from '@/hooks/useCategories'
import { transactionCategoryPreferencesKey, useTransactionCategoryPreferences } from '@/hooks/useTransactionCategoryPreferences'
import PersonalCategoryForm from './PersonalCategoryForm'

type CategoryOption = {
  id: string
  label: string
  name: string
  personal: boolean
  parentId?: string | null
  hasChildren: boolean
}

export default function TransactionCategoryPreferences({ options, parentOptions, canManage }: {
  options: CategoryOption[]
  parentOptions: { id: string, label: string }[]
  canManage: boolean
}) {
  const { data: saved, isError, isFetching, refetch } = useTransactionCategoryPreferences()
  const [draft, setDraft] = useState<Set<string> | null>(null)
  const [search, setSearch] = useState('')
  const [categoryMessage, setCategoryMessage] = useState('')
  const [editor, setEditor] = useState<{ id: string, mode: 'edit' | 'create' } | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [openParentId, setOpenParentId] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<CategoryOption | null>(null)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: async (ids: string[]) => {
      const result = await saveTransactionCategoryPreferences(ids)
      if (result.error) throw new Error(result.error)
      return ids
    },
    onSuccess: ids => {
      queryClient.setQueryData(transactionCategoryPreferencesKey, ids)
      setDraft(null)
    },
  })
  const deletion = useMutation({
    mutationFn: async (id: string) => {
      const result = await deletePersonalCategoryAction(id)
      if (result.error) throw new Error(result.error)
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: categoriesQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['dashboardData'] }),
      ])
    },
  })

  const selected = draft ?? new Set(saved ?? [])
  const selectionReady = Array.isArray(saved)
  const shownCount = options.filter(option => selected.has(option.id)).length
  const searchTerm = normalize(search.trim())
  const parentIds = new Set(parentOptions.map(option => option.id))
  const childrenByParent = new Map<string, CategoryOption[]>()
  for (const option of options) {
    if (!option.parentId || !parentIds.has(option.parentId)) continue
    const children = childrenByParent.get(option.parentId) ?? []
    children.push(option)
    childrenByParent.set(option.parentId, children)
  }
  const matchesSearch = (option: CategoryOption) => normalize(option.label).includes(searchTerm)
  const topLevel = options.filter(option => !option.parentId || !parentIds.has(option.parentId))
  const matches = topLevel.filter(option => matchesSearch(option) || childrenByParent.get(option.id)?.some(matchesSearch))
  const openParent = openParentId ? parentOptions.find(option => option.id === openParentId) : undefined
  const dialogChildren = openParent ? childrenByParent.get(openParent.id) ?? [] : []

  function toggleCategory(id: string, visible: boolean) {
    save.reset()
    setDraft(previous => {
      const next = new Set(previous ?? saved ?? [])
      if (visible) next.add(id)
      else next.delete(id)
      return saved && next.size === saved.length && saved.every(value => next.has(value)) ? null : next
    })
  }

  function onCategorySaved(message: string) {
    setEditor(null)
    if (openParentId) setCategoryMessage(message)
    else toast.success(message)
  }

  function showSubcategories(parentId: string) {
    setCategoryMessage('')
    if (!deletion.isPending) deletion.reset()
    setOpenParentId(parentId)
    dialog.current?.showModal()
  }

  function renderCategory(option: CategoryOption, inDialog = false) {
    const childCount = childrenByParent.get(option.id)?.length ?? 0
    return (
      <li key={option.id} className="px-3 py-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <label className="flex min-w-0 flex-1 items-center gap-3 text-sm">
            <input type="checkbox" checked={selected.has(option.id)} disabled={!selectionReady || save.isPending} onChange={event => toggleCategory(option.id, event.target.checked)} className="size-4 shrink-0 accent-primary" />
            <span className="min-w-0 break-words">
              <span className="block font-medium">{inDialog ? option.name : option.label}</span>
              <span className="block text-xs text-muted-foreground">
                {option.parentId ? (option.personal ? 'Subcategoria pessoal' : 'Subcategoria padrão') : (option.personal ? 'Categoria pessoal' : 'Categoria padrão')}
              </span>
            </span>
          </label>

          <div className="flex shrink-0 flex-wrap items-center gap-3 text-xs font-bold">
            {canManage && option.personal && (
              <>
                <button type="button" aria-label={'Editar ' + option.label} onClick={() => setEditor({ id: option.id, mode: 'edit' })} className="text-primary hover:underline">Editar</button>
                <button type="button" aria-label={'Excluir ' + option.label} disabled={deletion.isPending} onClick={() => setToDelete(option)} className="text-destructive hover:underline disabled:opacity-50">Excluir</button>
              </>
            )}
            {!inDialog && !option.parentId && (canManage || childCount > 0) && (
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={openParentId === option.id}
                aria-label={'Ver subcategorias de ' + option.label}
                onClick={() => showSubcategories(option.id)}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border px-2 text-foreground hover:bg-muted"
              >
                <span>{childCount > 0 ? childCount + (childCount === 1 ? ' subcategoria' : ' subcategorias') : 'Subcategorias'}</span>
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">expand_more</span>
              </button>
            )}
          </div>
        </div>
        {editor?.id === option.id && editor.mode === 'edit' && (
          <div className="mt-3">
            <PersonalCategoryForm
              parentOptions={parentOptions}
              category={{ ...option, label: option.name }}
              onCancel={() => setEditor(null)}
              onSaved={onCategorySaved}
            />
          </div>
        )}
      </li>
    )
  }

  function renderSelectionControls() {
    if (!selectionReady) return null
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{shownCount} de {options.length} visíveis</p>
          <button type="button" disabled={!draft || save.isPending} onClick={() => save.mutate([...selected])} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">
            {save.isPending ? 'Salvando…' : 'Salvar seleção'}
          </button>
        </div>
        {shownCount === 0 && <p className="text-sm text-muted-foreground">Marque pelo menos uma categoria para usar em um novo lançamento.</p>}
        {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
        {save.isSuccess && <p role="status" className="text-sm text-foreground">Seleção salva.</p>}
      </>
    )
  }

  const deletionStatus = (
    <>
      {deletion.isError && <p role="alert" className="text-sm text-destructive">{deletion.error.message}</p>}
      {deletion.isSuccess && <p role="status" className="text-sm text-foreground">Categoria excluída.</p>}
    </>
  )

  const confirmDeletion = (
    <ConfirmModal
      isOpen={Boolean(toDelete)}
      title="Excluir categoria"
      description={'Excluir ' + (toDelete?.label ?? '') + '? Os lançamentos já cadastrados serão preservados.'}
      onCancel={() => setToDelete(null)}
      onConfirm={() => {
        if (!toDelete || deletion.isPending) return
        setEditor(current => current?.id === toDelete.id ? null : current)
        setCategoryMessage('')
        deletion.mutate(toDelete.id)
        setToDelete(null)
      }}
    />
  )

  return (
    <section id="categorias-visiveis" aria-labelledby="transaction-category-preferences-title" className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div>
        <h2 id="transaction-category-preferences-title" className="text-base font-bold text-foreground">Categorias em novos lançamentos</h2>
        <p className="mt-1 text-sm text-muted-foreground">Marque as categorias e subcategorias que deseja usar e salve a seleção. Somente as marcadas aparecem em novos lançamentos.</p>
      </div>

      {!selectionReady && (
        <div className="space-y-2 text-sm text-muted-foreground">
          {saved === null || isError ? (
            <>
              <p role="alert">{saved === null ? 'A seleção de categorias depende de uma atualização do banco de dados.' : 'Não foi possível carregar a seleção de categorias.'}</p>
              <button type="button" disabled={isFetching} onClick={() => refetch()} className="font-bold text-primary">
                {isFetching ? 'Verificando…' : 'Verificar novamente'}
              </button>
            </>
          ) : (
            <p role="status">{isFetching ? 'Carregando preferências…' : 'Aguardando conexão…'}</p>
          )}
        </div>
      )}

      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ainda não há categorias disponíveis.</p>
      ) : (
        <>
          <label className="block space-y-1 text-sm font-medium">
            <span>Buscar categoria ou subcategoria</span>
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
          </label>

          {matches.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma categoria encontrada.</p>
          ) : (
            <ul aria-label="Categorias" className="divide-y divide-border rounded-xl border border-border">
              {matches.map(option => renderCategory(option))}
            </ul>
          )}

          {renderSelectionControls()}
        </>
      )}

      {!openParentId && deletionStatus}
      {!openParentId && confirmDeletion}
      <dialog
        ref={dialog}
        onClose={() => {
          setOpenParentId(null)
          setEditor(null)
          setToDelete(null)
        }}
        aria-labelledby="subcategories-dialog-title"
        className="m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl backdrop:bg-black/60 sm:p-6"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h2 id="subcategories-dialog-title" className="text-lg font-bold">
              {openParent ? 'Subcategorias de ' + openParent.label : 'Subcategorias'}
            </h2>
            <button type="button" aria-label="Fechar subcategorias" onClick={() => dialog.current?.close()} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted">
              <span aria-hidden="true" className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {dialogChildren.length > 0 ? (
            <ul aria-label="Subcategorias" className="divide-y divide-border rounded-xl border border-border">
              {dialogChildren.map(option => renderCategory(option, true))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Esta categoria ainda não tem subcategorias.</p>
          )}

          {canManage && openParent && (
            editor?.mode === 'create' && editor.id === openParent.id ? (
              <PersonalCategoryForm
                parentOptions={parentOptions}
                initialParentId={openParent.id}
                onCancel={() => setEditor(null)}
                onSaved={onCategorySaved}
              />
            ) : (
              <button type="button" onClick={() => setEditor({ id: openParent.id, mode: 'create' })} className="text-sm font-bold text-primary hover:underline">
                Nova subcategoria
              </button>
            )
          )}
          {categoryMessage && <p role="status" className="text-sm text-foreground">{categoryMessage}</p>}
          {deletionStatus}
          {renderSelectionControls()}
        </div>
        {openParentId && confirmDeletion}
      </dialog>
    </section>
  )
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}
