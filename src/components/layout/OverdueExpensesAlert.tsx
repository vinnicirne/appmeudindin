'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useOverdueExpenses } from '@/hooks/useOverdueExpenses'
import { OVERDUE_EXPENSES_PATH, overdueExpensesMessage } from '@/lib/overdueExpenses'

export function OverdueExpensesAlert() {
  const pathname = usePathname()
  const { data } = useOverdueExpenses()
  const count = data?.length ?? 0
  const showAlert = count > 0 && pathname !== OVERDUE_EXPENSES_PATH && pathname !== '/transactions/overdue'

  return (
    <div role="status">
      {showAlert && (
        <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-950 dark:text-amber-100">
          <span className="flex items-center gap-2 font-semibold">
            <span aria-hidden="true" className="material-symbols-outlined text-lg">warning</span>
            {overdueExpensesMessage(count)}
          </span>
          <Link href={OVERDUE_EXPENSES_PATH} className="shrink-0 font-semibold underline underline-offset-2">
            Ver contas
          </Link>
        </div>
      )}
    </div>
  )
}
