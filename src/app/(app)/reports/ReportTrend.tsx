'use client'

import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatReportMoney, type summarizeReport } from '@/lib/spendingReport'

const compactAmount = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

export default function ReportTrend({ data }: { data: ReturnType<typeof summarizeReport>['trend'] }) {
  const [chart, setChart] = useState<'bar' | 'line'>('bar')
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} minTickGap={18} />
      <YAxis width={44} axisLine={false} tickLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} tickFormatter={value => compactAmount.format(value)} />
      <Tooltip
        formatter={value => formatReportMoney(Number(value))}
        contentStyle={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--card-foreground)', borderRadius: 12 }}
        labelStyle={{ color: 'var(--card-foreground)' }}
      />
      <Legend />
    </>
  )

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Evolução no período</h2>
        <div role="group" aria-label="Tipo de gráfico" className="flex rounded-lg bg-muted p-1 text-xs font-medium">
          {(['bar', 'line'] as const).map(type => (
            <button
              key={type}
              type="button"
              aria-pressed={chart === type}
              className="rounded-md px-3 py-1.5 aria-pressed:bg-background aria-pressed:shadow-sm"
              onClick={() => setChart(type)}
            >
              {type === 'bar' ? 'Colunas' : 'Linha'}
            </button>
          ))}
        </div>
      </div>
      <div className="h-52 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          {chart === 'bar' ? (
            <BarChart data={data} accessibilityLayer>
              {axes}
              <Bar name="Receitas" dataKey="income" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              <Bar name="Despesas" dataKey="expense" fill="var(--destructive)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
            </BarChart>
          ) : (
            <LineChart data={data} accessibilityLayer>
              {axes}
              <Line name="Receitas" dataKey="income" stroke="var(--chart-1)" strokeWidth={2} isAnimationActive={false} />
              <Line name="Despesas" dataKey="expense" stroke="var(--destructive)" strokeWidth={2} isAnimationActive={false} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  )
}
