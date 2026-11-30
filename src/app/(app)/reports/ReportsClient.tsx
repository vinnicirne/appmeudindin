'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { getSpendingReport } from '@/app/actions/reportQueries'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateBR } from '@/lib/dateUtils'
import {
  categorizeReportRows, describeReportPeriod, formatReportMoney, isValidReportPeriod, reportStatus,
  reportType, summarizeReport, type ReportFilters, type ReportPeriod,
} from '@/lib/spendingReport'
import { downloadReportCsv, downloadReportPdf } from './reportDownloads'

const ReportTrend = dynamic(() => import('./ReportTrend'), {
  ssr: false,
  loading: () => <Skeleton className="h-80 rounded-2xl" />,
})

const initialFilters: ReportFilters = { type: 'ALL', status: 'ALL', search: '', category: '' }
const fieldClass = 'h-11 min-w-0 w-full rounded-lg border border-border bg-background px-2.5 text-base text-foreground sm:text-sm'
const labelClass = 'grid min-w-0 content-start gap-1.5 text-xs font-medium text-muted-foreground'
const cardClass = 'min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5'
const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const pageSize = 50

interface Props {
  accountId: string
  defaultPeriod: ReportPeriod
  view: 'dashboard' | 'reports'
}

export default function ReportsClient({ accountId, defaultPeriod, view }: Props) {
  const [period, setPeriod] = useState(defaultPeriod)
  const [draft, setDraft] = useState(defaultPeriod)
  const [filters, setFilters] = useState(initialFilters)
  const [expanded, setExpanded] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [visibleRows, setVisibleRows] = useState(pageSize)
  const [exporting, setExporting] = useState(false)
  const [periodError, setPeriodError] = useState(false)
  const { data, isError, isPending, isFetching, refetch } = useQuery({
    queryKey: ['dashboardData', 'spending-report', accountId, period.start, period.end],
    queryFn: () => getSpendingReport(period),
    staleTime: 0,
    gcTime: 60_000,
    retry: false,
  })

  const rows = useMemo(() => data ? categorizeReportRows(data.transactions, data.categories) : [], [data])
  const categories = useMemo(() => [...new Map(rows.map(row => [row.category.id, row.category])).values()]
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')), [rows])
  const report = useMemo(() => summarizeReport(rows, filters, period), [rows, filters, period])
  const isDashboard = view === 'dashboard'
  const showAnalysis = isDashboard || expanded
  const filterCount = Number(filters.type !== 'ALL') + Number(filters.status !== 'ALL') +
    Number(Boolean(filters.category)) + Number(Boolean(filters.search.trim()))
  const canExport = !isFetching && !isError && report.results.length > 0

  useEffect(() => {
    if (!expanded) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) setExpanded(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [expanded])

  function applyPeriod(next: ReportPeriod) {
    const valid = isValidReportPeriod(next)
    setDraft(next)
    setPeriodError(!valid)
    if (!valid) return
    if (next.start === period.start && next.end === period.end) return
    setPeriod(next)
    setFilters(current => ({ ...current, category: '' }))
    setVisibleRows(pageSize)
  }

  function changeFilter<K extends keyof ReportFilters>(field: K, value: ReportFilters[K]) {
    setFilters(current => ({ ...current, [field]: value }))
    setVisibleRows(pageSize)
  }

  function submitPeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    applyPeriod(draft)
  }

  async function exportPdf() {
    if (!canExport || exporting) return
    setExporting(true)
    try {
      await downloadReportPdf(report, period)
    } catch {
      toast.error('Não foi possível gerar o PDF. Tente novamente.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <main
      data-analysis-expanded={expanded ? '' : undefined}
      className={`mx-auto flex w-full flex-1 flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 lg:px-8 lg:py-6 ${expanded ? '' : 'max-w-7xl'}`}
    >
      <header className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-3 ${expanded ? 'sticky top-0 z-30 bg-background py-2' : ''}`}>
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-3xl">{isDashboard ? 'Saúde Financeira' : 'Relatórios'}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{describeReportPeriod(period)}</p>
        </div>
        <Button type="button" variant="outline" className="h-10" onClick={() => setExpanded(!expanded)} aria-pressed={expanded}>
          <span aria-hidden="true" className="material-symbols-outlined text-base">{expanded ? 'close_fullscreen' : 'open_in_full'}</span>
          {expanded ? 'Recolher tela' : 'Expandir tela'}
        </Button>
      </header>

      <section aria-label="Filtros" className={cardClass}>
        <form onSubmit={submitPeriod} className="grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap sm:gap-3">
          <label className={labelClass}>
            Data inicial
            <input type="date" className={fieldClass} value={draft.start} onChange={event => setDraft({ ...draft, start: event.target.value })} aria-invalid={periodError} />
          </label>
          <label className={labelClass}>
            Data final
            <input type="date" className={fieldClass} value={draft.end} onChange={event => setDraft({ ...draft, end: event.target.value })} aria-invalid={periodError} />
          </label>
          <Button type="submit" className="col-span-2 h-11">Aplicar período</Button>
          <Button type="button" variant="outline" className="h-10 sm:h-11" onClick={() => applyPeriod(defaultPeriod)}>Este mês</Button>
          <Button type="button" variant="outline" className="h-10 sm:h-11" onClick={() => applyPeriod({ start: '', end: '' })}>Todo o histórico</Button>
        </form>
        {periodError ? <p role="alert" className="mt-2 text-sm text-destructive">Informe datas válidas, com a data inicial anterior ou igual à final.</p> : null}

        <Button
          type="button"
          variant="ghost"
          className="mt-2 h-10 w-full justify-start px-0 lg:hidden"
          aria-expanded={filtersOpen}
          aria-controls="spending-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-base">tune</span>
          Filtros {filterCount ? `(${filterCount} ativos)` : ''}
        </Button>
        <div id="spending-filters" className={`grid-cols-2 gap-3 border-t border-border pt-3 lg:mt-4 lg:grid lg:grid-cols-4 ${filtersOpen ? 'grid' : 'hidden'}`}>
          <label className={labelClass}>
            Tipo
            <select className={fieldClass} value={filters.type} onChange={event => changeFilter('type', event.target.value as ReportFilters['type'])}>
              <option value="ALL">Receitas e despesas</option>
              <option value="INCOME">Receitas</option>
              <option value="EXPENSE">Despesas</option>
            </select>
          </label>
          <label className={labelClass}>
            Situação
            <select className={fieldClass} value={filters.status} onChange={event => changeFilter('status', event.target.value as ReportFilters['status'])}>
              <option value="ALL">Todas as situações</option>
              <option value="PAID">Pagos e recebidos</option>
              <option value="PENDING">Pendentes (a pagar e a receber)</option>
            </select>
          </label>
          <label className={labelClass}>
            Categoria
            <select className={fieldClass} value={filters.category} onChange={event => changeFilter('category', event.target.value)}>
              <option value="">Todas as categorias</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.label}</option>)}
            </select>
          </label>
          <label className={`col-span-2 lg:col-span-1 ${labelClass}`}>
            Buscar lançamentos
            <input type="search" value={filters.search} onChange={event => changeFilter('search', event.target.value)} placeholder="Descrição ou categoria" className={fieldClass} />
          </label>
        </div>
      </section>

      {isError ? (
        <section role="alert" className={cardClass}>
          <h2 className="font-semibold">Não foi possível carregar os lançamentos.</h2>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>Tentar novamente</Button>
        </section>
      ) : isPending ? (
        <div role="status" aria-label="Carregando lançamentos" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            {[0, 1, 2].map(item => <Skeleton key={item} className="h-28 rounded-2xl last:col-span-2 xl:last:col-span-1" />)}
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : (
        <>
          {report.results.length ? (
            <section aria-label="Resumo financeiro" className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3">
              <Metric label="Receitas" value={report.income} tone="text-primary" breakdown={[
                { label: 'Recebido', amount: report.receivedIncome }, { label: 'A receber', amount: report.pendingIncome },
              ]} />
              <Metric label="Despesas" value={report.expense} tone="text-destructive" breakdown={[
                { label: 'Pago', amount: report.paidExpense }, { label: 'A pagar', amount: report.pendingExpense },
              ]} />
              <Metric label="Resultado realizado" value={report.settledBalance} tone={report.settledBalance < 0 ? 'text-destructive' : 'text-primary'}
                className="col-span-2 xl:col-span-1"
                breakdown={[{ label: 'Projetado com pendências', amount: report.balance }]}
              />
            </section>
          ) : null}

          {showAnalysis && report.results.length ? (
            <div className={`grid gap-3 lg:grid-cols-2 ${expanded ? 'xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]' : ''}`}>
              <div className={`order-last min-w-0 lg:order-first lg:col-span-2 ${expanded ? 'xl:col-span-1' : ''}`}>
                <ReportTrend data={report.trend} />
              </div>
              <CategoryRanking title="Onde o dinheiro sai" categories={report.rankedExpenses} selected={filters.category} tone="expense" onSelect={category => changeFilter('category', category)} />
              <CategoryRanking title="De onde vem o dinheiro" categories={report.rankedIncome} selected={filters.category} tone="income" onSelect={category => changeFilter('category', category)} />
            </div>
          ) : null}

          <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <div>
                <h2 className="font-semibold">Lançamentos</h2>
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  {report.results.length.toLocaleString('pt-BR')} {report.results.length === 1 ? 'registro' : 'registros'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {expanded && report.results.length > visibleRows ? (
                  <Button type="button" variant="outline" className="h-10" onClick={() => setVisibleRows(report.results.length)}>Mostrar todos</Button>
                ) : null}
                <Button type="button" variant="outline" className="h-10" disabled={!canExport} onClick={() => downloadReportCsv(report.results)}>Exportar CSV</Button>
                <Button type="button" className="h-10" disabled={!canExport || exporting} onClick={exportPdf}>{exporting ? 'Gerando PDF…' : 'Baixar PDF'}</Button>
              </div>
            </div>
            {report.results.length ? (
              <>
                <div className="lg:overflow-x-auto" role="region" aria-label="Tabela de lançamentos" tabIndex={0}>
                  <table role="table" className="block w-full text-left text-sm lg:table">
                    <thead role="rowgroup" className="sr-only bg-muted/60 text-xs text-muted-foreground lg:not-sr-only lg:table-header-group">
                      <tr>
                        {['Data', 'Descrição', 'Categoria', 'Tipo', 'Situação', 'Valor'].map(label => (
                          <th key={label} scope="col" className="px-4 py-3 font-semibold last:text-right">{label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody role="rowgroup" className="block divide-y divide-border lg:table-row-group">
                      {report.results.slice(0, visibleRows).map(row => (
                        <tr role="row" key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-1 px-4 py-3 hover:bg-muted/30 lg:table-row">
                          <td role="cell" className="order-3 whitespace-nowrap text-xs text-muted-foreground lg:px-4 lg:py-3 lg:text-sm">{formatDateBR(row.date)}</td>
                          <td role="cell" className="order-1 break-words font-semibold lg:min-w-32 lg:max-w-80 lg:px-4 lg:py-3">{row.description || 'Sem descrição'}</td>
                          <td role="cell" className="order-5 break-words text-xs text-muted-foreground lg:px-4 lg:py-3 lg:text-sm">{row.category.label}</td>
                          <td role="cell" className="sr-only lg:not-sr-only lg:px-4 lg:py-3">{reportType(row)}</td>
                          <td role="cell" className="order-4 justify-self-end lg:px-4 lg:py-3">
                            <span className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${row.is_paid === true ? 'bg-primary/10 text-primary' : 'bg-muted text-foreground'}`}>
                              {reportStatus(row)}
                            </span>
                          </td>
                          <td role="cell" className={`order-2 whitespace-nowrap text-right font-semibold tabular-nums lg:px-4 lg:py-3 ${row.type === 'INCOME' ? 'text-primary' : 'text-destructive'}`}>
                            {row.type === 'INCOME' ? '+' : '−'}{formatReportMoney(Number(row.amount))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {report.results.length > visibleRows ? (
                  <div className="border-t border-border p-4 text-center">
                    <Button type="button" variant="outline" onClick={() => setVisibleRows(count => count + pageSize)}>Mostrar mais lançamentos</Button>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="border-t border-border px-4 py-10 text-center">
                <h3 className="font-medium">Nenhum lançamento encontrado</h3>
                <p className="mt-1 text-sm text-muted-foreground">Altere o período ou os filtros para buscar outros lançamentos.</p>
              </div>
            )}
          </section>
          {isDashboard ? (
            <div className="flex flex-wrap justify-end gap-2">
              <Link href="/reports" className={buttonVariants({ variant: 'outline', className: 'h-10' })}>Abrir relatórios</Link>
              <Link href="/add" className={buttonVariants({ className: 'h-10' })}>Novo lançamento</Link>
            </div>
          ) : null}
        </>
      )}
    </main>
  )
}

function Metric({ label, value, tone, className = '', breakdown }: {
  label: string
  value: number
  tone: string
  className?: string
  breakdown: { label: string; amount: number }[]
}) {
  return (
    <div className={`min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-5 ${className}`}>
      <h2 className="text-xs font-semibold text-muted-foreground sm:text-sm">{label}</h2>
      <p className={`mt-1 break-words text-lg font-bold tracking-tight tabular-nums sm:text-2xl ${tone}`}>{formatReportMoney(value)}</p>
      <dl className="mt-3 space-y-2 border-t border-border pt-2">
        {breakdown.map(item => (
          <div key={item.label} className="flex flex-wrap justify-between gap-x-2">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="break-words text-xs font-semibold tabular-nums sm:text-sm">{formatReportMoney(item.amount)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function CategoryRanking({ title, categories, selected, tone, onSelect }: {
  title: string
  categories: ReturnType<typeof summarizeReport>['rankedIncome']
  selected: string
  tone: 'income' | 'expense'
  onSelect: (category: string) => void
}) {
  const largest = categories[0]
  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {selected ? (
          <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => onSelect('')}>Limpar categoria</button>
        ) : null}
      </div>
      {largest ? (
        <>
          <p className="mt-2 text-xs text-muted-foreground">{tone === 'income' ? 'Maior fonte de entrada' : 'Maior categoria de gasto'}</p>
          <p className="mt-0.5 break-words font-semibold">{largest.label}</p>
          <ul className="mt-3 divide-y divide-border">
            {categories.map(category => (
              <li key={category.id}>
                <button
                  type="button"
                  aria-pressed={selected === category.id}
                  className="grid min-h-12 w-full grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1 rounded-md px-2 py-2 text-left text-sm hover:bg-muted aria-pressed:bg-primary/10"
                  onClick={() => onSelect(selected === category.id ? '' : category.id)}
                >
                  <span className="break-words font-medium">{category.label}</span>
                  <span className="text-right font-semibold tabular-nums">{formatReportMoney(category.amount)}</span>
                  <span aria-hidden="true" className="my-auto h-1.5 overflow-hidden rounded-full bg-muted">
                    <span className={`block h-full rounded-full ${tone === 'income' ? 'bg-primary' : 'bg-destructive'}`} style={{ width: category.share * 100 + '%' }} />
                  </span>
                  <span className="text-right text-xs text-muted-foreground">{percentage.format(category.share)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          {tone === 'income' ? 'Nenhuma receita para os filtros selecionados.' : 'Nenhuma despesa para os filtros selecionados.'}
        </p>
      )}
    </section>
  )
}
