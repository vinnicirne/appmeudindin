import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { formatDateBR } from '@/lib/dateUtils'
import { buildFinancialDiagnosis, type DiagnosisTransaction } from '@/lib/financialDiagnosis'
import { currentReportPeriod } from '@/lib/spendingReport'
import {
  buildCategorySpending,
  recentSpendingMonths,
  resolveSpendingMonth,
  spendingMonthPeriod,
} from '@/lib/categorySpending'
import CategoryPieChart from './CategoryPieChart'

export const metadata = {
  title: 'Saúde Financeira | Meu DinDin',
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 })
const cardClass = 'min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5'
const transactionColumns = 'id, date, description, category_id, type, amount, is_paid, is_recurring, installments'

function todayInSaoPaulo() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' }).format(new Date())
}

const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const monthShortName = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })

function monthLabel(month: string) {
  return monthName.format(new Date(`${month}-01T00:00:00Z`))
}

export default async function FinancialHealthPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const referenceDate = todayInSaoPaulo()
  const period = currentReportPeriod(referenceDate)
  const currentMonth = referenceDate.slice(0, 7)
  const requestedMonth = (await searchParams).mes
  const spendingMonth = resolveSpendingMonth(
    typeof requestedMonth === 'string' ? requestedMonth : undefined,
    currentMonth,
  )
  const spendingPeriod = spendingMonthPeriod(spendingMonth)

  const [monthTx, spendingTx, pendingTx, categories, budgets, goals, vaults, vaultTransactions] = await Promise.all([
    supabase.from('transactions').select(transactionColumns)
      .eq('user_id', user.id).gte('date', period.start).lte('date', period.end)
      .order('date', { ascending: true }).limit(2000),
    spendingMonth === currentMonth
      ? Promise.resolve(null)
      : supabase.from('transactions').select(transactionColumns)
        .eq('user_id', user.id).eq('type', 'EXPENSE')
        .gte('date', spendingPeriod.start).lte('date', spendingPeriod.end)
        .order('date', { ascending: true }).limit(2000),
    supabase.from('transactions').select(transactionColumns)
      .eq('user_id', user.id).or('is_paid.eq.false,is_paid.is.null')
      .order('date', { ascending: true }).limit(1000),
    supabase.from('categories').select('*'),
    supabase.from('budgets').select('category_id, amount').eq('user_id', user.id),
    supabase.from('goals').select('title, target_amount, current_amount').eq('user_id', user.id),
    supabase.from('vaults').select('id, name').eq('user_id', user.id),
    supabase.from('vault_transactions').select('vault_id, type, amount').eq('user_id', user.id),
  ])

  const transactionsById = new Map<string, DiagnosisTransaction>()
  for (const transaction of [...(monthTx.data ?? []), ...(pendingTx.data ?? [])]) {
    transactionsById.set(transaction.id, transaction as DiagnosisTransaction)
  }

  const vaultBalances = new Map<string, number>()
  for (const transaction of vaultTransactions.data ?? []) {
    const amount = Number(transaction.amount) || 0
    const delta = transaction.type === 'WITHDRAWAL' ? -amount : amount
    vaultBalances.set(transaction.vault_id, (vaultBalances.get(transaction.vault_id) ?? 0) + delta)
  }

  const diagnosis = buildFinancialDiagnosis({
    referenceDate,
    transactions: [...transactionsById.values()],
    categories: categories.data ?? [],
    budgets: budgets.data ?? [],
    goals: goals.data ?? [],
    vaults: (vaults.data ?? []).map(vault => ({ name: vault.name, balance: vaultBalances.get(vault.id) ?? 0 })),
  })
  const categorySpending = buildCategorySpending(
    (spendingTx?.data ?? monthTx.data ?? []) as DiagnosisTransaction[],
    categories.data ?? [],
  )
  const spendingMonths = recentSpendingMonths(currentMonth).map(month => ({
    month,
    label: month === currentMonth
      ? 'Este mês'
      : monthShortName.format(new Date(`${month}-01T00:00:00Z`)).replace('.', ''),
    href: month === currentMonth ? '/saude-financeira' : `/saude-financeira?mes=${month}`,
    selected: month === spendingMonth,
  }))
  const { metrics } = diagnosis
  const bills = [
    ...diagnosis.overdue.map(bill => ({ ...bill, overdue: true })),
    ...diagnosis.upcoming.map(bill => ({ ...bill, overdue: false })),
  ].slice(0, 5)

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 lg:px-8 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-3xl">Saúde Financeira</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Diagnóstico de {formatDateBR(diagnosis.period.start)} a {formatDateBR(diagnosis.period.end)}, com base nos seus registros.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/pendencias" className="inline-flex h-10 items-center rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white">
            Ver pendências
          </Link>
          <Link href="/reports" className="inline-flex h-10 items-center rounded-lg border border-border px-3 text-sm font-medium">
            Relatório detalhado
          </Link>
        </div>
      </header>

      {diagnosis.status === 'insufficient' ? (
        <section className={`${cardClass} border-emerald-500/40 bg-emerald-500/5`}>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Ainda falta base para diagnosticar</p>
          <h2 className="mt-2 text-2xl font-bold">Registre {diagnosis.missing.join(' e ')}</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Sem esses dados, qualquer nota seria chute. Cadastre o que falta e volte aqui para ver comprometimento da renda,
            previsão de fechamento, maiores vazamentos e ações prioritárias.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/onboarding" className="inline-flex h-11 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white">
              Montar base em 3 minutos
            </Link>
            <Link href="/add" className="inline-flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium">
              Adicionar lançamento
            </Link>
            <Link href="/transactions" className="inline-flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium">
              Ver extrato
            </Link>
          </div>
        </section>
      ) : (
        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className={`${cardClass} bg-emerald-950 text-white dark:bg-emerald-900`}>
            <p className="text-sm font-medium text-emerald-200">Nota do mês</p>
            <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-1">
              <strong className="text-6xl font-black leading-none">{diagnosis.score}</strong>
              <span className="pb-1 text-lg text-emerald-200">/ 100 · {diagnosis.band}</span>
            </div>
            <p className="mt-3 text-sm text-emerald-100/90">
              A nota resume seus registros atuais. Ela não prevê resultado nem substitui planejamento financeiro.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-white/10 p-3">
                <span className="text-emerald-200">Renda comprometida</span>
                <strong className="mt-1 block text-xl">{metrics.committedPercent === null ? '—' : `${Math.round(metrics.committedPercent)}%`}</strong>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <span className="text-emerald-200">Previsão de fechamento</span>
                <strong className="mt-1 block text-xl">{money.format(metrics.projectedMonthEndBalance)}</strong>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <span className="text-emerald-200">Renda do mês</span>
                <strong className="mt-1 block text-xl">{money.format(metrics.income)}</strong>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <span className="text-emerald-200">Despesas do mês</span>
                <strong className="mt-1 block text-xl">{money.format(metrics.expenses)}</strong>
              </div>
            </div>
          </div>

          <div className={cardClass}>
            <h2 className="font-bold">Por que essa nota?</h2>
            <ul className="mt-4 grid gap-4">
              {diagnosis.factors.map(factor => (
                <li key={factor.key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">{factor.label}</span>
                    <span className="shrink-0 text-muted-foreground">{factor.score}/{factor.maxScore}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.max(0, Math.min(100, factor.score / factor.maxScore * 100))}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{factor.explanation}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className={cardClass}>
          <CategoryPieChart
            spending={categorySpending}
            monthLabel={monthLabel(spendingMonth)}
            months={spendingMonths}
          />
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">Vencimentos e compromissos</h2>
            <Link href="/pendencias" className="shrink-0 text-sm font-medium text-emerald-700 underline dark:text-emerald-300">Abrir central</Link>
          </div>
          {bills.length ? (
            <ul className="mt-4 grid gap-3">
              {bills.map(bill => (
                <li key={bill.id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{bill.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateBR(bill.date)} · {bill.categoryLabel}{bill.isInstallment ? ' · parcela' : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <strong>{money.format(bill.amount)}</strong>
                    <span className={`block text-xs font-medium ${bill.overdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {bill.overdue ? 'Vencida' : 'A vencer'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Nenhuma conta vencida ou vencendo nos próximos 30 dias nos registros.</p>
          )}
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Próximos 30 dias</dt>
              <dd className="mt-1 font-bold">{money.format(diagnosis.upcomingNext30DaysTotal)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Depois deste mês</dt>
              <dd className="mt-1 font-bold">{money.format(diagnosis.futureCommitment.totalAfterThisMonth)}</dd>
              <dd className="text-xs text-muted-foreground">
                {diagnosis.futureCommitment.installmentCountAfterThisMonth} parcela(s) futura(s)
                {diagnosis.futureCommitment.percentOfIncome === null
                  ? ''
                  : ` · ${Math.round(diagnosis.futureCommitment.percentOfIncome)}% da renda do mês`}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className={cardClass}>
          <h2 className="text-sm font-medium text-muted-foreground">Reserva em caixinhas</h2>
          <p className="mt-2 text-2xl font-bold">{money.format(diagnosis.reserve.vaultTotal)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {diagnosis.reserve.monthsOfExpenses
              ? `Cerca de ${diagnosis.reserve.monthsOfExpenses.toFixed(1).replace('.', ',')} mês(es) das despesas atuais.`
              : 'Sem reserva registrada ou sem despesa para comparar.'}
          </p>
          <Link href="/vaults" className="mt-3 inline-block text-sm font-medium text-emerald-700 underline dark:text-emerald-300">Abrir caixinhas</Link>
        </div>
        <div className={cardClass}>
          <h2 className="text-sm font-medium text-muted-foreground">Metas</h2>
          <p className="mt-2 text-2xl font-bold">
            {diagnosis.goals.progress === null ? '—' : percent.format(Math.min(1, diagnosis.goals.progress))}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {money.format(diagnosis.goals.current)} de {money.format(diagnosis.goals.target)} em {diagnosis.goals.count} meta(s).
          </p>
          <Link href="/planning" className="mt-3 inline-block text-sm font-medium text-emerald-700 underline dark:text-emerald-300">Abrir metas</Link>
        </div>
        <div className={cardClass}>
          <h2 className="text-sm font-medium text-muted-foreground">Teto de gastos</h2>
          <p className="mt-2 text-2xl font-bold">{money.format(diagnosis.budgets.spentOnBudgetedCategories)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            de {money.format(diagnosis.budgets.limit)} em categorias com teto
            {diagnosis.budgets.exceeded.length ? ` · ${diagnosis.budgets.exceeded.length} teto(s) estourado(s)` : ''}.
          </p>
          <Link href="/budgets" className="mt-3 inline-block text-sm font-medium text-emerald-700 underline dark:text-emerald-300">Abrir teto</Link>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="font-bold">Plano de ação</h2>
        <ol className="mt-4 grid gap-3 md:grid-cols-3">
          {diagnosis.actions.map((action, index) => (
            <li key={action.title}>
              <Link href={action.href} className="flex h-full flex-col rounded-xl border border-border p-4 transition hover:border-emerald-500/60">
                <span className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Prioridade {index + 1}</span>
                <strong className="mt-2">{action.title}</strong>
                <span className="mt-1 text-sm text-muted-foreground">{action.description}</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-muted-foreground">
          Cálculo do mês atual: renda e despesas registradas, pendências, parcelas futuras, caixinhas, metas e teto.
          Lançamentos faltando ou sem baixa podem mudar a leitura.
        </p>
      </section>
    </main>
  )
}
