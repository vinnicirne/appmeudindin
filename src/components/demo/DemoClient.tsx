'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'
import { withUtmParams } from '@/lib/checkoutLink'
import { trackInitiateCheckout, type FbqFunction } from '@/lib/metaPixel'
import { SUPPORT_WHATSAPP_URL } from '@/components/public/PublicInfoPage'
import { buildDemoDiagnosis, demoCategories, demoGoals, demoPending, demoSummary, formatDemoCurrency } from '@/lib/demoData'

type Screen =
  | 'inicio' | 'saude' | 'relatorios' | 'graficos' | 'extrato' | 'pendencias'
  | 'categorias' | 'caixinhas' | 'metas' | 'teto' | 'bonus' | 'perfil'

const menuItems: { screen: Screen; icon: string; label: string }[] = [
  { screen: 'inicio', icon: 'home', label: 'Início' },
  { screen: 'saude', icon: 'space_dashboard', label: 'Saúde Financeira' },
  { screen: 'relatorios', icon: 'summarize', label: 'Relatórios' },
  { screen: 'graficos', icon: 'pie_chart', label: 'Gráficos' },
  { screen: 'extrato', icon: 'receipt_long', label: 'Extrato' },
  { screen: 'pendencias', icon: 'event_upcoming', label: 'Pendências' },
  { screen: 'categorias', icon: 'category', label: 'Minhas categorias' },
  { screen: 'caixinhas', icon: 'account_balance', label: 'Caixinhas' },
  { screen: 'metas', icon: 'savings', label: 'Metas' },
  { screen: 'teto', icon: 'donut_large', label: 'Teto de Gastos' },
  { screen: 'bonus', icon: 'redeem', label: 'Bônus' },
]

const bonusSummaries = [
  ['Plano de 7 dias para organizar o salário', 'Roteiro dia a dia para registrar receitas, contas, vencimentos, categorias e a primeira caixinha.'],
  ['Mapa de vencimentos e dívidas', 'Modelo para reunir contas e parcelas por data, situação e prioridade de ação.'],
  ['Roteiro de 30 dias para montar reserva/caixinha', 'Quatro semanas para criar a regra de aporte e acompanhar a reserva no app.'],
] as const

const transactions = [
  { id: 'salario', description: 'Salário', category: 'Receita', amount: 3550, type: 'income', paid: true },
  { id: 'moradia', description: 'Moradia', category: 'Moradia', amount: 330, type: 'expense', paid: true },
  { id: 'alimentacao', description: 'Alimentação', category: 'Alimentação', amount: 493.3, type: 'expense', paid: true },
  { id: 'transporte', description: 'Transporte', category: 'Transporte', amount: 388.1, type: 'expense', paid: true },
  { id: 'lazer', description: 'Lazer', category: 'Lazer', amount: 286, type: 'expense', paid: true },
  { id: 'outros', description: 'Outros', category: 'Outros', amount: 449.1, type: 'expense', paid: true },
  ...demoPending.map((item) => ({
    id: item.id,
    description: item.label,
    category: item.category,
    amount: item.amount,
    type: item.type,
    paid: false,
  })),
] as const

function PurchaseTrustDetails({ dark = false }: { dark?: boolean }) {
  const text = dark ? 'text-emerald-50' : 'text-muted-foreground'
  const link = dark
    ? 'text-white underline underline-offset-2 hover:text-emerald-100'
    : 'font-bold text-emerald-700 underline underline-offset-2 hover:text-emerald-950 dark:text-emerald-300'
  return (
    <div className={`mt-4 space-y-3 text-sm leading-6 ${text}`}>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 font-semibold">
        <li><Link href="/reembolso" className={link}>Garantia de 7 dias</Link></li>
        <li>Pagamento seguro via Kiwify</li>
        <li>Pix, cartão ou boleto</li>
        <li><a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noreferrer" className={link}>Suporte pelo WhatsApp</a></li>
      </ul>
      <p>No checkout da Kiwify, serão pedidos os dados necessários para o pagamento e para liberar seu acesso pelo e-mail informado.</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Finalize o pagamento na Kiwify.</li>
        <li>Receba o e-mail de acesso e verifique também a caixa de spam.</li>
        <li>Abra o link, defina sua senha e entre no Meu Din Din.</li>
      </ol>
    </div>
  )
}

export function DemoClient({ checkoutUrl }: { checkoutUrl: string | null }) {
  const [screen, setScreen] = useState<Screen>('saude')
  const [menuOpen, setMenuOpen] = useState(false)
  const search = useSyncExternalStore(
    () => () => {},
    () => window.location.search,
    () => '',
  )
  const buyHref = checkoutUrl ? withUtmParams(checkoutUrl, search) : null
  const diagnosis = buildDemoDiagnosis()
  const balance = demoSummary.income - demoSummary.expenses
  const monthLabel = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date())
  const monthTitle = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)

  const handleBuyClick = () => {
    const fbq = (window as Window & { fbq?: FbqFunction }).fbq
    trackInitiateCheckout(fbq)
  }

  const go = (next: Screen) => {
    setScreen(next)
    setMenuOpen(false)
  }

  const buyButton = (className: string, label = `Comprar por ${MEU_DIN_DIN_OFFER.fullLabel}`) =>
    buyHref ? (
      <a href={buyHref} onClick={handleBuyClick} className={className}>{label}</a>
    ) : (
      <Link href="/cadastro" className={className}>Criar conta</Link>
    )

  const purchasePanel = (
    <section className="rounded-2xl bg-[#1a5b48] p-5 text-white shadow-sm">
      <h2 className="text-lg font-bold">Quer usar com seus valores reais?</h2>
      <p className="mt-1 text-sm text-emerald-50">
        Acesso por {MEU_DIN_DIN_OFFER.fullLabel}, sem cadastro no Meu Din Din antes do pagamento.
        Bônus incluídos no menu Bônus após a liberação do acesso.
      </p>
      {buyHref && <PurchaseTrustDetails dark />}
      <div className="mt-4">
        {buyButton('inline-flex rounded-xl bg-white px-6 py-3.5 font-extrabold text-emerald-950 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#1a5b48]')}
      </div>
    </section>
  )

  const transactionList = (
    <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden divide-y divide-border/40">
      {transactions.map((item) => (
        <div key={item.id} className={`p-3.5 flex items-center justify-between ${!item.paid ? 'bg-amber-50/20 dark:bg-amber-950/10' : ''}`}>
          <div className="flex items-center gap-3 min-w-0">
            <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.paid ? 'bg-[#1db576]/10 text-[#1db576]' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-700'}`}>
              <span aria-hidden="true" className="material-symbols-outlined text-base">{item.paid ? 'check_circle' : 'radio_button_unchecked'}</span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-semibold text-foreground truncate">{item.description}</p>
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shrink-0 ${item.paid ? 'bg-[#1db576]/10 text-[#1db576]' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'}`}>
                  {item.type === 'income' ? (item.paid ? 'Recebido' : 'A Receber') : (item.paid ? 'Pago' : 'A Pagar')}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground truncate">{item.category} · dado fictício</p>
            </div>
          </div>
          <span className={`font-bold text-sm shrink-0 ${item.type === 'income' ? 'text-[#1db576]' : 'text-[#e74c4c]'}`}>
            {item.type === 'income' ? '+' : '-'}{formatDemoCurrency(item.amount)}
          </span>
        </div>
      ))}
    </div>
  )

  const categoryBars = (
    <div className="grid gap-4">
      {demoCategories.map((item) => (
        <div key={item.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">{item.name}</span>
            <strong>{formatDemoCurrency(item.amount)}</strong>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-amber-500" style={{ width: `${item.percent}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{item.percent}% das despesas do exemplo</p>
        </div>
      ))}
    </div>
  )

  let content: React.ReactNode

  if (screen === 'inicio') {
    content = (
      <main className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full relative pb-24 sm:pb-6">
        <div className="flex items-center justify-between mb-4 mt-2 px-4">
          <span aria-hidden="true" className="material-symbols-outlined text-lg text-muted-foreground">arrow_back_ios_new</span>
          <h1 className="text-lg font-bold text-foreground">{monthTitle}</h1>
          <span aria-hidden="true" className="material-symbols-outlined text-lg text-muted-foreground">arrow_forward_ios</span>
        </div>
        <section className="bg-[#1a5b48] text-white rounded-3xl p-5 shadow-sm mb-4">
          <div className="flex flex-col gap-1 mb-3">
            <span className="text-white/80 text-xs font-semibold">Saldo Livre Disponível</span>
            <span className="text-3xl font-extrabold tracking-tight">{formatDemoCurrency(balance)}</span>
          </div>
          <div className="mb-4">
            <div className="inline-flex bg-[#23735b] px-3 py-1 rounded-full items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold text-white/95">6 baixado(s) · 4 pendente(s)</span>
              <span className="text-[11px] font-semibold text-white/95 ml-1 flex items-center gap-1">
                <span aria-hidden="true" className="material-symbols-outlined text-[12px]">savings</span>
                Guardado: {formatDemoCurrency(demoGoals[0].current)}
              </span>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => go('extrato')} className="flex-1 bg-[#1db576] hover:bg-[#1db576]/90 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-lg">add</span><span className="text-sm">Receita</span>
            </button>
            <button type="button" onClick={() => go('extrato')} className="flex-1 bg-[#e74c4c] hover:bg-[#e74c4c]/90 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-lg">remove</span><span className="text-sm">Despesa</span>
            </button>
          </div>
        </section>
        <section className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-card p-4 rounded-2xl border border-border shadow-sm flex flex-col gap-2">
            <div className="flex items-center gap-2 text-foreground/70">
              <span className="w-6 h-6 rounded-full bg-[#1db576]/10 flex items-center justify-center text-[#1db576]"><span aria-hidden="true" className="material-symbols-outlined text-[14px]">arrow_upward</span></span>
              <span className="text-xs font-semibold">Receitas</span>
            </div>
            <div><p className="text-[#1db576] font-bold text-lg">{formatDemoCurrency(demoSummary.income)}</p><p className="text-[9px] text-muted-foreground mt-0.5 font-medium">No mês selecionado</p></div>
          </div>
          <div className="bg-card p-4 rounded-2xl border border-border shadow-sm flex flex-col gap-2">
            <div className="flex items-center gap-2 text-foreground/70">
              <span className="w-6 h-6 rounded-full bg-[#e74c4c]/10 flex items-center justify-center text-[#e74c4c]"><span aria-hidden="true" className="material-symbols-outlined text-[14px]">arrow_downward</span></span>
              <span className="text-xs font-semibold">Despesas</span>
            </div>
            <div><p className="text-[#e74c4c] font-bold text-lg">{formatDemoCurrency(demoSummary.expenses)}</p><p className="text-[9px] text-muted-foreground mt-0.5 font-medium">No mês selecionado</p></div>
          </div>
        </section>
        <section className="bg-card rounded-2xl p-3 mb-3 border border-border/80 shadow-sm">
          <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-base text-primary">calendar_month</span>Filtrar por data:
          </p>
          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
            {['Mês', 'Hoje', 'Ontem', 'Outro dia'].map((label, index) => (
              <span key={label} className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${index === 0 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>{label}</span>
            ))}
          </div>
        </section>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-lg font-bold text-foreground">Transações do Mês</h2>
          <span className="text-xs text-muted-foreground font-semibold">{transactions.length} registro(s)</span>
        </div>
        {transactionList}
        <div className="mt-4">{purchasePanel}</div>
      </main>
    )
  } else if (screen === 'saude') {
    const cardClass = 'min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5'
    content = (
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4 pb-24 sm:gap-5 sm:px-6 sm:pb-6 lg:px-8 lg:py-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-3xl">Saúde Financeira</h1>
            <p className="mt-1 text-sm text-muted-foreground">Diagnóstico do exemplo fictício, calculado como no app.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => go('pendencias')} className="inline-flex h-10 items-center rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white">Ver pendências</button>
            <button type="button" onClick={() => go('relatorios')} className="inline-flex h-10 items-center rounded-lg border border-border px-3 text-sm font-medium">Relatório detalhado</button>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className={`${cardClass} bg-emerald-950 text-white dark:bg-emerald-900`}>
            <p className="text-sm font-medium text-emerald-200">Nota do mês</p>
            <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-1">
              <strong className="text-6xl font-black leading-none">{diagnosis.score}</strong>
              <span className="pb-1 text-lg text-emerald-200">/ 100 · {diagnosis.band}</span>
            </div>
            <p className="mt-3 text-sm text-emerald-100/90">A nota resume os registros do exemplo. Ela não prevê resultado nem substitui planejamento financeiro.</p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-white/10 p-3"><span className="text-emerald-200">Renda comprometida</span><strong className="mt-1 block text-xl">{Math.round(diagnosis.metrics.committedPercent ?? 0)}%</strong></div>
              <div className="rounded-xl bg-white/10 p-3"><span className="text-emerald-200">Previsão de fechamento</span><strong className="mt-1 block text-xl">{formatDemoCurrency(diagnosis.metrics.projectedMonthEndBalance)}</strong></div>
              <div className="rounded-xl bg-white/10 p-3"><span className="text-emerald-200">Renda do mês</span><strong className="mt-1 block text-xl">{formatDemoCurrency(diagnosis.metrics.income)}</strong></div>
              <div className="rounded-xl bg-white/10 p-3"><span className="text-emerald-200">Despesas do mês</span><strong className="mt-1 block text-xl">{formatDemoCurrency(diagnosis.metrics.expenses)}</strong></div>
            </div>
          </div>
          <div className={cardClass}>
            <h2 className="font-bold">Por que essa nota?</h2>
            <ul className="mt-4 grid gap-4">
              {diagnosis.factors.map((factor) => (
                <li key={factor.key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">{factor.label}</span>
                    <span className="shrink-0 text-muted-foreground">{factor.score}/{factor.maxScore}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(0, Math.min(100, factor.score / factor.maxScore * 100))}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{factor.explanation}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <div className={cardClass}><h2 className="font-bold">Maiores vazamentos do mês</h2><div className="mt-4">{categoryBars}</div></div>
          <div className={cardClass}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold">Vencimentos e compromissos</h2>
              <button type="button" onClick={() => go('pendencias')} className="shrink-0 text-sm font-medium text-emerald-700 underline dark:text-emerald-300">Abrir central</button>
            </div>
            <ul className="mt-4 grid gap-3">
              {demoPending.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0"><p className="truncate font-medium">{item.label}</p><p className="text-xs text-muted-foreground">{item.due} · {item.category}</p></div>
                  <strong>{formatDemoCurrency(item.amount)}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className={cardClass}><h2 className="text-sm font-medium text-muted-foreground">Reserva em caixinhas</h2><p className="mt-2 text-2xl font-bold">{formatDemoCurrency(diagnosis.reserve.vaultTotal)}</p><button type="button" onClick={() => go('caixinhas')} className="mt-3 text-sm font-medium text-emerald-700 underline dark:text-emerald-300">Abrir caixinhas</button></div>
          <div className={cardClass}><h2 className="text-sm font-medium text-muted-foreground">Metas</h2><p className="mt-2 text-2xl font-bold">{formatDemoCurrency(diagnosis.goals.current)}</p><p className="mt-1 text-xs text-muted-foreground">de {formatDemoCurrency(diagnosis.goals.target)} em {diagnosis.goals.count} meta(s).</p><button type="button" onClick={() => go('metas')} className="mt-3 text-sm font-medium text-emerald-700 underline dark:text-emerald-300">Abrir metas</button></div>
          <div className={cardClass}><h2 className="text-sm font-medium text-muted-foreground">Teto de gastos</h2><p className="mt-2 text-2xl font-bold">{formatDemoCurrency(diagnosis.budgets.spentOnBudgetedCategories)}</p><button type="button" onClick={() => go('teto')} className="mt-3 text-sm font-medium text-emerald-700 underline dark:text-emerald-300">Abrir teto</button></div>
        </section>

        <section className={cardClass}>
          <h2 className="font-bold">Plano de ação</h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-3">
            {diagnosis.actions.map((action, index) => (
              <li key={action.title} className="rounded-xl border border-border p-4">
                <span className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Prioridade {index + 1}</span>
                <strong className="mt-2 block">{action.title}</strong>
                <span className="mt-1 block text-sm text-muted-foreground">{action.description}</span>
              </li>
            ))}
          </ol>
        </section>
        {purchasePanel}
      </main>
    )
  } else if (screen === 'bonus') {
    content = (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-4 pb-24 sm:px-6 sm:pb-6 lg:px-8 lg:py-6">
        <header>
          <h1 className="text-xl font-bold tracking-tight sm:text-3xl">Bônus</h1>
          <p className="mt-1 text-sm text-muted-foreground">Guias práticos incluídos no acesso ao Meu Din Din.</p>
        </header>
        {bonusSummaries.map(([title, summary], index) => (
          <article key={title} className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Bônus {index + 1} · incluído</p>
            <h2 className="mt-1 text-lg font-bold tracking-tight sm:text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{summary}</p>
            <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <span aria-hidden="true" className="material-symbols-outlined text-base">lock</span>
              Conteúdo completo liberado no menu Bônus após o acesso.
            </p>
          </article>
        ))}
        {purchasePanel}
      </main>
    )
  } else if (screen === 'pendencias') {
    content = (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-4 pb-24 sm:px-6 sm:pb-6 lg:px-8 lg:py-6">
        <header><h1 className="text-xl font-bold tracking-tight sm:text-3xl">Pendências</h1><p className="mt-1 text-sm text-muted-foreground">Atrasadas, vencimentos de hoje e próximos 30 dias, por data.</p></header>
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <h2 className="font-bold">Próximos vencimentos do exemplo</h2>
          <ul className="mt-3 divide-y divide-border/50">
            {demoPending.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span><strong className="block">{item.label}</strong><span className="text-muted-foreground">{item.category} · {item.due}</span></span>
                <strong className={item.type === 'income' ? 'text-[#1db576]' : 'text-[#e74c4c]'}>{item.type === 'income' ? '+' : '-'}{formatDemoCurrency(item.amount)}</strong>
              </li>
            ))}
          </ul>
        </section>
        {purchasePanel}
      </main>
    )
  } else if (screen === 'caixinhas') {
    content = (
      <main className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full relative pb-24 sm:pb-6">
        <div className="flex items-center justify-between mb-6 mt-2 px-2"><h1 className="text-xl font-bold text-foreground">Caixinhas</h1><span className="bg-primary/10 text-primary w-8 h-8 rounded-full flex items-center justify-center"><span aria-hidden="true" className="material-symbols-outlined text-[18px]">add</span></span></div>
        <section className="bg-card rounded-3xl p-6 shadow-sm border border-border/50 mb-6">
          <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-1">Total Guardado</p>
          <p className="text-3xl font-black text-foreground mb-1">{formatDemoCurrency(demoGoals.reduce((sum, goal) => sum + goal.current, 0))}</p>
          <p className="text-xs text-muted-foreground">Valores fictícios da demonstração.</p>
        </section>
        <div className="flex flex-col gap-4">
          {demoGoals.map((goal) => {
            const percent = Math.round(goal.current / goal.target * 100)
            return (
              <article key={goal.name} className="bg-card rounded-3xl shadow-sm border border-border/50 p-5">
                <div className="flex items-center gap-4">
                  <span className="w-12 h-12 rounded-full bg-[#1db576] flex items-center justify-center text-white shrink-0"><span aria-hidden="true" className="material-symbols-outlined">savings</span></span>
                  <div><h2 className="font-bold text-sm text-foreground">{goal.name}</h2><p className="text-lg font-black text-foreground mt-0.5">{formatDemoCurrency(goal.current)}</p></div>
                </div>
                <div className="mt-4"><div className="flex justify-between text-[10px] font-bold text-muted-foreground mb-1.5"><span>Progresso</span><span>{percent}% de {formatDemoCurrency(goal.target)}</span></div><div className="w-full bg-muted rounded-full h-1.5 overflow-hidden"><div className="h-full bg-[#1db576]" style={{ width: `${percent}%` }} /></div></div>
              </article>
            )
          })}
        </div>
        <div className="mt-4">{purchasePanel}</div>
      </main>
    )
  } else if (screen === 'metas') {
    const totalSaved = demoGoals.reduce((sum, goal) => sum + goal.current, 0)
    const totalTarget = demoGoals.reduce((sum, goal) => sum + goal.target, 0)
    content = (
      <main className="flex-1 w-full max-w-4xl mx-auto p-4 sm:p-6 md:p-8 flex flex-col gap-6 pb-24 sm:pb-8">
        <header><h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Metas &amp; Sonhos 🎯</h1><p className="text-sm text-muted-foreground">Guarde dinheiro e acompanhe a realização dos seus objetivos.</p></header>
        <section className="bg-card rounded-3xl p-6 shadow-sm border border-border/50">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Guardado em Metas</p>
          <h2 className="text-3xl font-black text-foreground tracking-tight mt-1">{formatDemoCurrency(totalSaved)}</h2>
          <p className="mt-2 text-sm text-muted-foreground">Objetivo total acumulado: <strong className="text-primary">{formatDemoCurrency(totalTarget)}</strong></p>
        </section>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {demoGoals.map((goal) => {
            const percent = Math.round(goal.current / goal.target * 100)
            return (
              <article key={goal.name} className="bg-card rounded-3xl p-5 shadow-sm border border-border/60">
                <h2 className="font-extrabold text-base text-foreground">{goal.name}</h2>
                <p className="mt-3 text-xl font-black text-foreground">{formatDemoCurrency(goal.current)}</p>
                <p className="text-sm font-bold text-muted-foreground">de {formatDemoCurrency(goal.target)} · {percent}%</p>
                <div className="relative h-2.5 bg-muted rounded-full overflow-hidden mt-3"><div className="absolute left-0 top-0 h-full rounded-full bg-primary" style={{ width: `${percent}%` }} /></div>
              </article>
            )
          })}
        </div>
        {purchasePanel}
      </main>
    )
  } else {
    const titles: Record<string, [string, string]> = {
      relatorios: ['Relatórios', 'Resumo do exemplo fictício por receitas, despesas e categorias.'],
      graficos: ['Gráficos', 'Despesas do exemplo fictício por categoria.'],
      extrato: ['Extrato', 'Lançamentos fictícios do mês, com baixados e pendentes.'],
      categorias: ['Minhas categorias', 'Categorias usadas nos lançamentos do exemplo.'],
      teto: ['Teto de Gastos', 'Acompanhe categorias que precisam de limite no mês.'],
      perfil: ['Meu Perfil', 'Na demonstração, nenhum dado pessoal é coletado.'],
    }
    const [title, description] = titles[screen]
    content = (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-4 pb-24 sm:px-6 sm:pb-6 lg:px-8 lg:py-6">
        <header><h1 className="text-xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{description}</p></header>
        {screen === 'extrato' ? transactionList : (
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            {screen === 'perfil' ? (
              <div className="space-y-3 text-sm leading-6 text-muted-foreground">
                <p>Você está vendo o Meu Din Din com dados fictícios, sem cadastro.</p>
                <p>Depois da compra, o acesso é liberado pelo e-mail informado no checkout, com link para definir sua senha.</p>
                <Link href="/login" className="font-bold text-emerald-700 underline dark:text-emerald-300">Já tenho conta</Link>
              </div>
            ) : categoryBars}
          </section>
        )}
        {purchasePanel}
      </main>
    )
  }

  const navButton = (item: (typeof menuItems)[number], drawer = false) => (
    <button
      key={item.screen}
      type="button"
      aria-current={screen === item.screen ? 'page' : undefined}
      onClick={() => go(item.screen)}
      className={`flex w-full items-center gap-3 px-4 ${drawer ? 'py-3.5' : 'py-3'} rounded-2xl text-left transition-colors font-medium ${
        screen === item.screen
          ? drawer ? 'bg-primary text-primary-foreground shadow-md font-bold' : 'bg-primary/10 text-primary font-bold'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[20px]">{item.icon}</span>
      <span className="text-sm">{item.label}</span>
    </button>
  )

  return (
    <div className="app-shell flex min-h-screen w-full flex-col bg-background text-foreground sm:flex-row">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-card p-4 sm:flex">
        <div className="mb-4 flex shrink-0 items-center gap-3 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xl font-bold text-primary-foreground">$</div>
          <h1 className="text-xl font-extrabold tracking-tight text-foreground">Meu DinDin</h1>
        </div>
        <nav aria-label="Menu principal" className="flex min-h-12 flex-1 flex-col gap-2 overflow-y-auto">
          {menuItems.map((item) => navButton(item))}
        </nav>
        <nav aria-label="Conta" className="mt-2 flex shrink-0 flex-col gap-1 border-t border-border pt-2">
          {navButton({ screen: 'perfil', icon: 'person', label: 'Meu Perfil' })}
        </nav>
        <div className="mt-3 rounded-2xl bg-[#1a5b48] p-4 text-white">
          <p className="text-sm font-extrabold">{MEU_DIN_DIN_OFFER.fullLabel}</p>
          <p className="mt-1 text-xs text-emerald-50">Garantia de 7 dias · pagamento via Kiwify</p>
          <div className="mt-3">{buyButton('inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-emerald-950 hover:bg-emerald-50', 'Comprar agora')}</div>
        </div>
      </aside>

      <div className="app-shell-content flex min-h-0 flex-1 flex-col overflow-y-auto pb-20 sm:pb-0">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border/50 bg-background p-4 sm:hidden">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMenuOpen(true)} title="Menu Principal" aria-label="Abrir menu principal" className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted">
              <span aria-hidden="true" className="material-symbols-outlined text-[26px]">menu</span>
            </button>
            <button type="button" onClick={() => go('inicio')} className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-lg font-bold text-primary-foreground shadow-sm">$</span>
              <span className="text-xl font-extrabold tracking-tight text-foreground">Meu DinDin</span>
            </button>
          </div>
          <div className="flex items-center gap-1 text-foreground">
            <button type="button" onClick={() => go('extrato')} title="Buscar Lançamentos" aria-label="Buscar lançamentos" className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-muted">
              <span aria-hidden="true" className="material-symbols-outlined text-[24px]">search</span>
            </button>
            <button type="button" onClick={() => go('pendencias')} title="Alertas & Notificações" aria-label="Ver pendências" className="relative flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-muted">
              <span aria-hidden="true" className="material-symbols-outlined text-[24px]">notifications</span>
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-background bg-red-500" />
            </button>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-100 px-4 py-2 text-xs font-bold text-amber-950">
          <span>Demonstração com dados fictícios · nenhum valor desta página é real</span>
          <span>{MEU_DIN_DIN_OFFER.fullLabel} · garantia de 7 dias</span>
        </div>

        {content}

        <footer className="flex flex-wrap gap-x-5 gap-y-2 px-4 py-6 text-sm font-semibold text-muted-foreground sm:px-6">
          <Link href="/help" className="hover:underline">Ajuda</Link>
          <Link href="/termos" className="hover:underline">Termos</Link>
          <Link href="/privacidade" className="hover:underline">Privacidade</Link>
          <Link href="/reembolso" className="hover:underline">Reembolso</Link>
        </footer>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 sm:hidden">
          <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="absolute bottom-0 left-0 top-0 flex w-4/5 max-w-xs flex-col overflow-y-auto border-r border-border bg-card p-6 shadow-2xl">
            <div className="mb-4 flex shrink-0 items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-lg font-bold text-primary-foreground">$</span>
                <span className="text-lg font-extrabold text-foreground">Meu DinDin</span>
              </div>
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground">
                <span aria-hidden="true" className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
            <nav aria-label="Menu principal" className="flex flex-1 flex-col gap-2 overflow-y-auto">
              {menuItems.map((item) => navButton(item, true))}
            </nav>
            <nav aria-label="Conta" className="mt-2 flex shrink-0 flex-col gap-1 border-t border-border pt-2">
              {navButton({ screen: 'perfil', icon: 'person', label: 'Meu Perfil' }, true)}
            </nav>
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-20 z-40 border-t border-emerald-900/10 bg-white/95 px-5 py-3 shadow-[0_-8px_30px_rgba(6,78,59,0.12)] backdrop-blur dark:bg-card/95 sm:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <p className="text-sm font-extrabold leading-tight text-foreground">
            <span className="text-emerald-700 dark:text-emerald-300">{MEU_DIN_DIN_OFFER.fullLabel}</span><br />
            <span className="text-xs font-semibold text-muted-foreground">Garantia de 7 dias · Kiwify</span>
          </p>
          {buyButton('shrink-0 rounded-2xl bg-emerald-700 px-6 py-3.5 font-extrabold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2', 'Comprar agora')}
        </div>
      </div>

      <nav aria-label="Navegação inferior" className="fixed bottom-0 left-0 right-0 z-[9999] flex h-20 items-center justify-around border-t border-border/50 bg-card px-2 pb-safe sm:hidden">
        {([
          { screen: 'inicio', icon: 'home', label: 'Início' },
          { screen: 'saude', icon: 'space_dashboard', label: 'Saúde Financeira' },
          { screen: 'extrato', icon: 'receipt_long', label: 'Extrato' },
          { screen: 'metas', icon: 'account_balance_wallet', label: 'Metas' },
          { screen: 'perfil', icon: 'person', label: 'Perfil' },
        ] as const).map((item) => (
          <button key={item.screen} type="button" aria-current={screen === item.screen ? 'page' : undefined} onClick={() => go(item.screen)} className="relative z-50 flex h-full w-[4.5rem] flex-col items-center justify-center gap-1 text-center">
            <span className={`flex items-center justify-center rounded-full px-3 py-1 ${screen === item.screen ? 'bg-primary/15 text-primary' : 'text-muted-foreground'}`}>
              <span aria-hidden="true" className="material-symbols-outlined text-2xl">{item.icon}</span>
            </span>
            <span className={`flex min-h-6 items-center text-[10px] font-semibold leading-3 ${screen === item.screen ? 'text-primary' : 'text-muted-foreground'}`}>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
