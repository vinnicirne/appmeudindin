'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { CategorySpending, CategorySpendingSlice } from '@/lib/categorySpending'

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const percent = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export interface SpendingMonthOption {
  month: string
  label: string
  href: string
  selected: boolean
}

function SliceTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: CategorySpendingSlice }> }) {
  if (!active || !payload?.length) return null
  const slice = payload[0].payload
  return (
    <div className="rounded-xl border border-border bg-card p-3 text-sm shadow-md">
      <p className="font-bold">{slice.label}</p>
      <p className="font-bold" style={{ color: slice.color }}>{money.format(slice.amount)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{percent.format(slice.share)} das despesas do mês</p>
    </div>
  )
}

export default function CategoryPieChart({
  spending,
  monthLabel,
  months,
}: {
  spending: CategorySpending
  monthLabel: string
  months: SpendingMonthOption[]
}) {
  const [selectedSliceId, setSelectedSliceId] = useState<string | null>(null)
  const toggleSlice = (sliceId: string) =>
    setSelectedSliceId(current => (current === sliceId ? null : sliceId))

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold">Para onde foi seu dinheiro</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Despesas de {monthLabel} por categoria. Toque numa fatia para destacar na lista.
          </p>
        </div>
        <nav aria-label="Mês das despesas" className="flex flex-wrap gap-1.5">
          {months.map(option => (
            <Link
              key={option.month}
              href={option.href}
              aria-current={option.selected ? 'page' : undefined}
              className={`inline-flex h-8 items-center rounded-full border px-2.5 text-xs font-medium transition ${
                option.selected
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-border text-muted-foreground hover:border-emerald-500/60 hover:text-foreground'
              }`}
            >
              {option.label}
            </Link>
          ))}
        </nav>
      </div>

      {spending.items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-5 text-center">
          <p className="text-sm font-medium">Nenhuma despesa registrada em {monthLabel}.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Quando você lançar gastos nesse mês, a pizza mostra aqui onde o dinheiro saiu mais.
          </p>
          <Link
            href="/add"
            className="mt-3 inline-flex h-10 items-center rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white"
          >
            Adicionar lançamento
          </Link>
        </div>
      ) : (
        <div className="mt-2 grid items-center gap-2 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
          <div className="relative mx-auto h-60 w-full max-w-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={spending.slices}
                  dataKey="amount"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={2}
                  stroke="none"
                  onClick={(_, index) => toggleSlice(spending.slices[index].id)}
                  className="cursor-pointer outline-none"
                >
                  {spending.slices.map(slice => (
                    <Cell
                      key={slice.id}
                      fill={slice.color}
                      opacity={selectedSliceId && selectedSliceId !== slice.id ? 0.3 : 1}
                    />
                  ))}
                </Pie>
                <Tooltip content={<SliceTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Total</span>
              <strong className="text-lg leading-tight">{money.format(spending.total)}</strong>
            </div>
          </div>

          <ol className="grid max-h-72 gap-1 overflow-y-auto pr-1" aria-label="Categorias de despesa">
            {spending.items.map(item => {
              const highlighted = selectedSliceId === item.sliceId
              const dimmed = selectedSliceId !== null && !highlighted
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleSlice(item.sliceId)}
                    aria-pressed={highlighted}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                      highlighted ? 'bg-emerald-500/10 ring-1 ring-emerald-500/50' : 'hover:bg-muted/60'
                    } ${dimmed ? 'opacity-45' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">{item.label}</span>
                    <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                      {percent.format(item.share)}
                    </span>
                    <strong className="w-24 shrink-0 text-right">{money.format(item.amount)}</strong>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </div>
  )
}
