'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { saveTransactionCategoryPreferences } from '@/app/actions/transactionCategoryPreferencesActions'
import { transactionCategoryPreferencesKey, useTransactionCategoryPreferences } from '@/hooks/useTransactionCategoryPreferences'

type CategoryOption = { id: string, label: string, personal: boolean }

export default function TransactionCategoryPreferences({ options }: { options: CategoryOption[] }) {
  const { data: saved, isError, isFetching, refetch } = useTransactionCategoryPreferences()
  const [draft, setDraft] = useState<Set<string> | null>(null)
  const [search, setSearch] = useState('')
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: async (selectedIds: string[]) => {
      const result = await saveTransactionCategoryPreferences(selectedIds)
      if (result.error) throw new Error(result.error)
      return selectedIds
    },
    onSuccess: selectedIds => {
      queryClient.setQueryData(transactionCategoryPreferencesKey, selectedIds)
      setDraft(null)
    },
  })

  const selected = draft ?? new Set(saved ?? [])
  const shownCount = options.filter(option => selected.has(option.id)).length
  const searchTerm = normalize(search.trim())
  const matches = options.filter(option => normalize(option.label).includes(searchTerm))

  function toggleCategory(id: string, visible: boolean) {
    save.reset()
    setDraft(previous => {
      const next = new Set(previous ?? saved ?? [])
      if (visible) next.add(id)
      else next.delete(id)
      return saved && next.size === saved.length && saved.every(value => next.has(value)) ? null : next
    })
  }

  return (
    <section id="categorias-visiveis" aria-labelledby="transaction-category-preferences-title" className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div>
        <h2 id="transaction-category-preferences-title" className="text-base font-bold text-foreground">Categorias em novos lançamentos</h2>
        <p className="mt-1 text-sm text-muted-foreground">Marque as categorias e subcategorias que deseja usar e salve a seleção. Somente as marcadas aparecem em novos lançamentos.</p>
      </div>

      {saved === undefined ? (
        isError ? (
          <>
            <p role="alert" className="text-sm text-destructive">Não foi possível carregar a seleção de categorias.</p>
            <button type="button" disabled={isFetching} onClick={() => refetch()} className="text-sm font-bold text-primary">Tentar novamente</button>
          </>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">{isFetching ? 'Carregando preferências…' : 'Aguardando conexão…'}</p>
        )
      ) : saved === null ? (
        <>
          <p role="alert" className="text-sm text-muted-foreground">A seleção de categorias depende de uma atualização do banco de dados.</p>
          <button type="button" disabled={isFetching} onClick={() => refetch()} className="text-sm font-bold text-primary">
            {isFetching ? 'Verificando…' : 'Verificar novamente'}
          </button>
        </>
      ) : options.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ainda não há categorias disponíveis.</p>
      ) : (
        <>
          <label className="block space-y-1 text-sm font-medium">
            <span>Buscar categoria</span>
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
          </label>
          <fieldset disabled={save.isPending} className="max-h-80 divide-y divide-border overflow-y-auto rounded-xl border border-border">
            <legend className="sr-only">Todas as categorias disponíveis</legend>
            {matches.length === 0 ? (
              <p className="px-3 py-3 text-sm text-muted-foreground">Nenhuma categoria encontrada.</p>
            ) : matches.map(option => (
              <label key={option.id} className="flex cursor-pointer items-center gap-3 px-3 py-3 text-sm">
                <input type="checkbox" checked={selected.has(option.id)} onChange={event => toggleCategory(option.id, event.target.checked)} className="size-4 shrink-0 accent-primary" />
                <span className="min-w-0 flex-1 break-words">{option.label}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{option.personal ? 'Pessoal' : 'Padrão'}</span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{shownCount} de {options.length} visíveis</p>
            <button
              type="button"
              disabled={!draft || save.isPending}
              onClick={() => save.mutate([...selected])}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50"
            >
              {save.isPending ? 'Salvando…' : 'Salvar seleção'}
            </button>
          </div>
          {shownCount === 0 && <p className="text-sm text-muted-foreground">Marque pelo menos uma categoria para usar em um novo lançamento.</p>}
          {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
          {save.isSuccess && <p role="status" className="text-sm text-foreground">Seleção salva.</p>}
        </>
      )}
    </section>
  )
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}
