'use client'

import Link from 'next/link'
import { useState } from 'react'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'
import { demoCategories, demoGoals, demoPending, demoSummary, formatDemoCurrency } from '@/lib/demoData'

const tabs = ['Resumo', 'Pendências', 'Categorias', 'Metas'] as const

export function DemoClient() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Resumo')
  const balance = demoSummary.income - demoSummary.expenses
  return (
    <main className="min-h-screen bg-[#f4fbf7] px-5 py-6 text-slate-950 sm:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-extrabold"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-700 text-xl text-white" aria-hidden="true">$</span>Meu Din Din</Link>
          <Link href="/login" className="rounded-full px-3 py-2 text-sm font-bold text-emerald-900 hover:underline">Já tenho conta</Link>
        </header>
        <section className="mt-10">
          <p className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-amber-950">Demonstração com dados fictícios</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-black tracking-tight sm:text-5xl">Conheça o Meu Din Din sem cadastro.</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-700">Nenhum valor desta página é real. Navegue pelas áreas para ver como receitas, despesas, pendências, categorias e metas ficam organizadas.</p>
        </section>
        <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Áreas da demonstração">
          {tabs.map((item) => (
            <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={`shrink-0 rounded-full px-5 py-3 text-sm font-extrabold focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2 ${tab === item ? 'bg-emerald-700 text-white' : 'bg-white text-emerald-950 ring-1 ring-emerald-900/15 hover:bg-emerald-50'}`}>{item}</button>
          ))}
        </div>
        <section className="mt-4 rounded-[2rem] border border-emerald-900/10 bg-white p-5 shadow-xl shadow-emerald-900/5 sm:p-8" aria-live="polite">
          {tab === 'Resumo' && (
            <div>
              <h2 className="text-2xl font-black">Resumo fictício do mês</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-emerald-50 p-5"><p className="text-sm font-bold text-slate-600">Entradas</p><p className="mt-2 text-2xl font-black text-emerald-800">{formatDemoCurrency(demoSummary.income)}</p></div>
                <div className="rounded-2xl bg-rose-50 p-5"><p className="text-sm font-bold text-slate-600">Saídas</p><p className="mt-2 text-2xl font-black text-rose-800">{formatDemoCurrency(demoSummary.expenses)}</p></div>
                <div className="rounded-2xl bg-slate-950 p-5 text-white"><p className="text-sm font-bold text-emerald-200">Saldo do exemplo</p><p className="mt-2 text-2xl font-black">{formatDemoCurrency(balance)}</p></div>
              </div>
              <p className="mt-6 leading-7 text-slate-700">Ainda há {formatDemoCurrency(demoSummary.pendingExpenses)} em despesas pendentes e {formatDemoCurrency(demoSummary.pendingIncome)} a receber neste exemplo.</p>
            </div>
          )}
          {tab === 'Pendências' && (
            <div><h2 className="text-2xl font-black">Pendências e vencimentos</h2><ul className="mt-6 divide-y divide-slate-100">
              {demoPending.map((item) => <li key={item.id} className="flex items-center justify-between gap-4 py-4"><span><strong className="block">{item.label}</strong><span className="text-sm text-slate-600">{item.category} · {item.due}</span></span><strong className={item.type === 'income' ? 'text-emerald-800' : 'text-rose-800'}>{item.type === 'income' ? '+' : '-'}{formatDemoCurrency(item.amount)}</strong></li>)}
            </ul></div>
          )}
          {tab === 'Categorias' && (
            <div><h2 className="text-2xl font-black">Gastos por categoria</h2><div className="mt-6 space-y-5">
              {demoCategories.map((item) => <div key={item.name}><div className="flex justify-between gap-3 font-bold"><span>{item.name}</span><span>{formatDemoCurrency(item.amount)} · {item.percent}%</span></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${item.percent}%` }} /></div></div>)}
            </div></div>
          )}
          {tab === 'Metas' && (
            <div><h2 className="text-2xl font-black">Metas e caixinha</h2><div className="mt-6 grid gap-4 sm:grid-cols-2">
              {demoGoals.map((goal) => { const percent = Math.round((goal.current / goal.target) * 100); return <article key={goal.name} className="rounded-3xl bg-emerald-50 p-6"><h3 className="font-black">{goal.name}</h3><p className="mt-3 text-2xl font-black text-emerald-900">{formatDemoCurrency(goal.current)}</p><p className="text-sm font-semibold text-slate-600">de {formatDemoCurrency(goal.target)} · {percent}%</p><div className="mt-4 h-3 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${percent}%` }} /></div></article> })}
            </div></div>
          )}
        </section>
        <section className="mt-6 flex flex-col items-start justify-between gap-5 rounded-[2rem] bg-emerald-800 p-7 text-white sm:flex-row sm:items-center">
          <div><h2 className="text-2xl font-black">Quer organizar seus valores reais?</h2><p className="mt-2 text-emerald-50">Plano anual por {MEU_DIN_DIN_OFFER.fullLabel}.</p></div>
          <Link href="/cadastro" className="shrink-0 rounded-2xl bg-white px-6 py-4 font-extrabold text-emerald-950 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-emerald-800">Criar conta</Link>
        </section>
        <footer className="flex flex-wrap gap-x-5 gap-y-2 py-8 text-sm font-semibold text-slate-700">
          <Link href="/help" className="hover:underline">Ajuda</Link><Link href="/termos" className="hover:underline">Termos</Link><Link href="/privacidade" className="hover:underline">Privacidade</Link><Link href="/reembolso" className="hover:underline">Reembolso</Link>
        </footer>
      </div>
    </main>
  )
}
