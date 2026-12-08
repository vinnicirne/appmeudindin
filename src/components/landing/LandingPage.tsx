import Link from 'next/link'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'
import { demoCategories, demoPending, demoSummary, formatDemoCurrency } from '@/lib/demoData'

const features = [
  ['swap_horiz', 'Receitas e despesas', 'Registre o que entra e o que sai, com categorias e extrato filtrável.'],
  ['event_upcoming', 'Pendentes e vencimentos', 'Veja contas a pagar, valores a receber e o que já foi liquidado.'],
  ['pie_chart', 'Relatórios e gráficos', 'Entenda em quais categorias o dinheiro está sendo usado.'],
  ['savings', 'Caixinhas e metas', 'Separe valores para objetivos e acompanhe o progresso.'],
  ['donut_large', 'Teto de gastos', 'Defina limites por categoria para não perder o controle.'],
  ['category', 'Categorias do seu jeito', 'Organize os lançamentos com categorias que fazem sentido para você.'],
] as const

export function LandingPage() {
  const balance = demoSummary.income - demoSummary.expenses
  return (
    <main className="min-h-screen bg-[#f4fbf7] text-slate-950">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight" aria-label="Meu Din Din, página inicial">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-700 text-xl text-white" aria-hidden="true">$</span>
          Meu Din Din
        </Link>
        <nav className="flex items-center gap-2 text-sm font-bold" aria-label="Acesso">
          <Link className="rounded-full px-3 py-2 text-emerald-900 underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-emerald-700" href="/login">Entrar</Link>
          <Link className="rounded-full bg-emerald-700 px-4 py-2 text-white shadow-sm hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2" href="/cadastro">Criar conta</Link>
        </nav>
      </header>

      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:pb-24 lg:pt-16">
        <div>
          <p className="mb-4 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-emerald-900">Controle financeiro sem planilha complicada</p>
          <h1 className="max-w-2xl text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">Veja para onde seu dinheiro está indo.</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-700">Organize receitas, despesas, contas pendentes e vencimentos em um só lugar. Abra, lance e enxergue o mês sem montar fórmulas.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/demo" className="rounded-2xl bg-emerald-700 px-6 py-4 text-center font-extrabold text-white shadow-lg shadow-emerald-700/20 hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2">Ver a demo sem cadastro</Link>
            <Link href="/cadastro" className="rounded-2xl border-2 border-emerald-700 bg-white px-6 py-4 text-center font-extrabold text-emerald-900 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2">Começar por {MEU_DIN_DIN_OFFER.fullLabel}</Link>
          </div>
          <p className="mt-4 text-sm font-medium text-slate-600">Preço visível antes do cadastro: <strong className="text-slate-950">{MEU_DIN_DIN_OFFER.fullLabel}</strong>.</p>
        </div>

        <div className="rounded-[2rem] border border-emerald-900/10 bg-white p-5 shadow-2xl shadow-emerald-900/10" aria-label="Prévia com dados fictícios">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">Exemplo fictício</p><h2 className="text-xl font-black">Resumo do mês</h2></div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">Demo</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-emerald-50 p-4"><p className="text-xs font-bold text-slate-600">Entradas</p><p className="mt-1 font-black text-emerald-800">{formatDemoCurrency(demoSummary.income)}</p></div>
            <div className="rounded-2xl bg-rose-50 p-4"><p className="text-xs font-bold text-slate-600">Saídas</p><p className="mt-1 font-black text-rose-800">{formatDemoCurrency(demoSummary.expenses)}</p></div>
          </div>
          <div className="mt-3 rounded-2xl bg-slate-950 p-4 text-white"><p className="text-xs font-bold text-emerald-200">Saldo do exemplo</p><p className="mt-1 text-2xl font-black">{formatDemoCurrency(balance)}</p></div>
          <h3 className="mt-6 font-black">Próximas pendências</h3>
          <ul className="mt-3 space-y-3">
            {demoPending.slice(0, 3).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0">
                <span><span className="block font-bold">{item.label}</span><span className="text-xs font-medium text-slate-600">{item.due}</span></span>
                <strong className="text-rose-800">-{formatDemoCurrency(item.amount)}</strong>
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-2" aria-label="Gastos fictícios por categoria">
            {demoCategories.slice(0, 3).map((item) => (
              <div key={item.name}>
                <div className="flex justify-between text-xs font-bold"><span>{item.name}</span><span>{item.percent}%</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${item.percent}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
          <h2 className="max-w-2xl text-3xl font-black tracking-tight sm:text-4xl">O essencial para acompanhar seu dinheiro</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([icon, title, text]) => (
              <article key={title} className="rounded-3xl border border-slate-200 p-6">
                <span className="material-symbols-outlined text-3xl text-emerald-700" aria-hidden="true">{icon}</span>
                <h3 className="mt-4 text-lg font-black">{title}</h3><p className="mt-2 leading-7 text-slate-700">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-2">
        <div className="rounded-[2rem] bg-emerald-800 p-7 text-white sm:p-9">
          <p className="text-sm font-extrabold uppercase tracking-wide text-emerald-200">Plano anual</p>
          <p className="mt-3 text-5xl font-black">{MEU_DIN_DIN_OFFER.priceLabel}<span className="text-lg font-bold"> / ano</span></p>
          <p className="mt-4 leading-7 text-emerald-50">Acesso às ferramentas de organização financeira do Meu Din Din pelo período anual contratado.</p>
          <Link href="/cadastro" className="mt-7 inline-block rounded-2xl bg-white px-6 py-4 font-extrabold text-emerald-950 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-emerald-800">Criar minha conta</Link>
        </div>
        <div>
          <h2 className="text-3xl font-black tracking-tight">Perguntas frequentes</h2>
          <div className="mt-6 space-y-3">
            {[
              ['Preciso cadastrar para conhecer?', 'Não. A demo usa dados fictícios e abre sem cadastro.'],
              ['Quanto custa?', `O plano anual custa ${MEU_DIN_DIN_OFFER.fullLabel}. O preço também aparece no cadastro antes do pagamento.`],
              ['Ele substitui meu banco?', 'Não. O Meu Din Din é uma ferramenta de organização e acompanhamento dos lançamentos que você registra.'],
            ].map(([q, a]) => (
              <details key={q} className="rounded-2xl border border-slate-200 bg-white p-5">
                <summary className="cursor-pointer font-black focus:outline-none focus:ring-2 focus:ring-emerald-700">{q}</summary>
                <p className="mt-3 leading-7 text-slate-700">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-emerald-900/10 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-8 text-sm font-semibold text-slate-700 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Meu Din Din — organização financeira descomplicada.</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Links institucionais">
            <Link className="hover:text-emerald-800 hover:underline" href="/help">Ajuda</Link>
            <Link className="hover:text-emerald-800 hover:underline" href="/termos">Termos</Link>
            <Link className="hover:text-emerald-800 hover:underline" href="/privacidade">Privacidade</Link>
            <Link className="hover:text-emerald-800 hover:underline" href="/reembolso">Reembolso</Link>
          </nav>
        </div>
      </footer>
    </main>
  )
}
