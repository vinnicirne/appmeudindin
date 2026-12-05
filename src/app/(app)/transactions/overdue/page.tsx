'use client'

import Link from 'next/link'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { togglePaidTransactionAction } from '@/app/actions/transactionActions'
import { overdueExpensesOptions, useOverdueExpenses } from '@/hooks/useOverdueExpenses'
import { formatDateBR } from '@/lib/dateUtils'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function OverdueExpensesPage() {
  const { data, isPending, isError, refetch } = useOverdueExpenses()
  const queryClient = useQueryClient()
  const payment = useMutation({
    mutationFn: async (id: string) => {
      const result = await togglePaidTransactionAction(id, true)
      if (result.error) throw new Error(result.error)
    },
    onSuccess: async (_, id) => {
      const { queryKey } = overdueExpensesOptions
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, expenses => expenses?.filter(expense => expense.id !== id))
      toast.success('Conta marcada como paga.')
      await queryClient.invalidateQueries({ queryKey: ['dashboardData'] })
    },
    onError: () => toast.error('Não foi possível marcar a conta como paga. Tente novamente.'),
  })

  return (
    <main className="mx-auto w-full max-w-md flex-1 p-4 pb-24">
      <Link href="/transactions" className="text-sm font-semibold text-primary hover:underline">
        Voltar ao extrato
      </Link>
      <h1 className="mb-4 mt-2 text-xl font-bold">Contas vencidas</h1>

      {isPending && <p role="status" className="text-sm text-muted-foreground">Carregando contas…</p>}
      {isError && (
        <div className="mb-3 text-sm">
          <p role="alert">Não foi possível atualizar as contas vencidas.</p>
          <button type="button" onClick={() => refetch()} className="mt-2 font-semibold text-primary hover:underline">
            Tentar novamente
          </button>
        </div>
      )}
      {!isError && data?.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">Você está em dia com suas contas.</p>
      )}
      {data && data.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {data.map(expense => (
            <li key={expense.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold">{expense.description}</p>
                <p className="text-xs text-muted-foreground">Venceu em {formatDateBR(expense.date)}</p>
                <p className="mt-1 text-sm font-semibold">{currency.format(expense.amount)}</p>
              </div>
              <button
                type="button"
                disabled={payment.isPending}
                aria-label={`Marcar ${expense.description} como paga`}
                onClick={() => payment.mutate(expense.id)}
                className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-primary hover:bg-muted disabled:opacity-50"
              >
                {payment.isPending && payment.variables === expense.id ? 'Salvando…' : 'Marcar como paga'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
