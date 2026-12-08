'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { togglePaidTransactionAction } from '@/app/actions/transactionActions'
import { overdueExpensesOptions } from '@/hooks/useOverdueExpenses'
import { pendingItemsOptions, usePendingItems } from '@/hooks/usePendingItems'
import { formatDateBR } from '@/lib/dateUtils'
import { groupPendingItems, type PendingItem } from '@/lib/pendingItems'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function PendingItemsPage() {
  const { data, isPending, isError, refetch } = usePendingItems()
  const queryClient = useQueryClient()
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const summary = useMemo(() => groupPendingItems(data ?? []), [data])

  const settle = useMutation({
    mutationFn: async (item: PendingItem) => {
      const result = await togglePaidTransactionAction(item.id, true)
      if (result.error) throw new Error(result.error)
      return item
    },
    onSuccess: async item => {
      const { queryKey } = pendingItemsOptions
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, items => items?.filter(entry => entry.id !== item.id))
      setConfirmingId(null)
      toast.success(item.type === 'INCOME' ? 'Recebimento marcado como recebido.' : 'Conta marcada como paga.')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboardData'] }),
        queryClient.invalidateQueries({ queryKey: overdueExpensesOptions.queryKey }),
      ])
    },
    onError: () => toast.error('Não foi possível dar baixa. Tente novamente.'),
  })

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-4 pb-24 sm:px-6 sm:pb-6 lg:px-8 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-3xl">Pendências</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Atrasadas, vencimentos de hoje e próximos 30 dias, por data.
          </p>
        </div>
        <Link href="/add" className="inline-flex h-10 items-center rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white">
          Novo lançamento
        </Link>
      </header>

      {isPending && <p role="status" className="text-sm text-muted-foreground">Carregando pendências…</p>}
      {isError && (
        <section className="rounded-2xl border border-border bg-card p-4 text-sm">
          <p role="alert">Não foi possível atualizar as pendências.</p>
          <button type="button" onClick={() => refetch()} className="mt-2 font-semibold text-primary hover:underline">
            Tentar novamente
          </button>
        </section>
      )}

      {!isPending && !isError && summary.count === 0 && (
        <section className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5">
          <h2 className="text-lg font-bold">Nada pendente por aqui</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Não há contas ou recebimentos em aberto até os próximos 30 dias.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/add" className="inline-flex h-11 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white">
              Adicionar lançamento
            </Link>
            <Link href="/onboarding" className="inline-flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium">
              Montar base em 3 minutos
            </Link>
          </div>
        </section>
      )}

      {!isPending && !isError && summary.count > 0 && (
        <>
          <section aria-label="Totais das pendências" className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-4">
              <p className="text-xs text-muted-foreground">A pagar</p>
              <strong className="mt-1 block truncate text-base sm:text-xl">{currency.format(summary.payableTotal)}</strong>
            </div>
            <div className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-4">
              <p className="text-xs text-muted-foreground">A receber</p>
              <strong className="mt-1 block truncate text-base sm:text-xl">{currency.format(summary.receivableTotal)}</strong>
            </div>
            <div className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-4">
              <p className="text-xs text-muted-foreground">Total geral</p>
              <strong className="mt-1 block truncate text-base sm:text-xl">{currency.format(summary.total)}</strong>
              <span className="text-xs text-muted-foreground">{summary.count} item(ns)</span>
            </div>
          </section>

          {summary.groups.filter(group => group.items.length > 0).map(group => (
            <section key={group.key} aria-labelledby={`pending-${group.key}`} className="overflow-hidden rounded-2xl border border-border bg-card">
              <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border p-4">
                <div>
                  <h2 id={`pending-${group.key}`} className="font-bold">{group.label}</h2>
                  <p className="text-xs text-muted-foreground">{group.description}</p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <strong className="block text-sm text-foreground">{currency.format(group.total)}</strong>
                  {group.payableTotal > 0 && <span>A pagar {currency.format(group.payableTotal)}</span>}
                  {group.payableTotal > 0 && group.receivableTotal > 0 && <span> · </span>}
                  {group.receivableTotal > 0 && <span>A receber {currency.format(group.receivableTotal)}</span>}
                </div>
              </header>
              <ul className="divide-y divide-border">
                {group.items.map(item => {
                  const isIncome = item.type === 'INCOME'
                  const isConfirming = confirmingId === item.id
                  const isSaving = settle.isPending && settle.variables?.id === item.id
                  return (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="break-words text-sm font-semibold">{item.description}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.categoryLabel} · {group.key === 'overdue' ? 'Venceu em' : 'Vence em'} {formatDateBR(item.date)}
                        </p>
                        <p className="mt-1 text-sm">
                          <strong>{currency.format(item.amount)}</strong>{' '}
                          <span className={isIncome ? 'font-medium text-emerald-700 dark:text-emerald-300' : 'font-medium text-amber-700 dark:text-amber-300'}>
                            {isIncome ? 'A receber' : 'A pagar'}
                          </span>
                        </p>
                      </div>
                      {isConfirming ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted-foreground">Confirmar baixa?</span>
                          <button
                            type="button"
                            disabled={settle.isPending}
                            onClick={() => settle.mutate(item)}
                            className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            {isSaving ? 'Salvando…' : 'Confirmar'}
                          </button>
                          <button
                            type="button"
                            disabled={settle.isPending}
                            onClick={() => setConfirmingId(null)}
                            className="rounded-xl border border-border px-3 py-2 text-xs font-semibold disabled:opacity-50"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={settle.isPending}
                          aria-label={`Dar baixa em ${item.description}`}
                          onClick={() => setConfirmingId(item.id)}
                          className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-primary hover:bg-muted disabled:opacity-50"
                        >
                          {isIncome ? 'Marcar recebido' : 'Marcar paga'}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </>
      )}
    </main>
  )
}
