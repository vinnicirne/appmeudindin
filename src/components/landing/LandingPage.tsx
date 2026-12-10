import Link from 'next/link'
import { BONUSES } from '@/lib/bonuses'
import { demoCategories, demoPending, formatDemoCurrency } from '@/lib/demoData'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'
import { CheckoutCta, DemoCta } from './LandingCtas'
import { MoneySimulator } from './MoneySimulator'

const benefits = [
  {
    icon: 'event_upcoming',
    title: 'Saiba o que vence antes de vencer',
    text: 'Contas a pagar, valores a receber e pendências reunidos por vencimento, para o mês não te pegar de surpresa.',
  },
  {
    icon: 'pie_chart',
    title: 'Descubra para onde o salário está indo',
    text: 'Receitas, despesas e categorias com extrato filtrável, relatórios e Saúde Financeira a partir dos seus lançamentos.',
  },
  {
    icon: 'savings',
    title: 'Separe para guardar sem confundir o saldo',
    text: 'Caixinhas, metas e teto de gastos para enxergar o que já tem destino e o que realmente está livre.',
  },
] as const

const steps = [
  {
    title: '1. Lance o que entra e o que sai',
    text: 'Registre receitas, despesas e vencimentos do seu jeito, com categorias. Sem planilha e sem fórmulas.',
  },
  {
    title: '2. Acompanhe pendências e limites',
    text: 'Veja o que está pendente, o que já foi liquidado e quais categorias estão perto do teto que você definiu.',
  },
  {
    title: '3. Revise e ajuste a rota',
    text: 'Use Saúde Financeira, relatórios, caixinhas e metas para decidir o próximo passo com o mês à vista.',
  },
] as const

const faqs = [
  [
    'O simulador guarda ou envia meus valores?',
    'Não. O cálculo acontece só nesta página, a partir do que você digita. Nada é enviado, armazenado ou incluído nos eventos de medição da página.',
  ],
  [
    'Preciso conectar meu banco?',
    'Não. O Meu Din Din organiza os lançamentos que você registra. Ele não é banco, não movimenta seu dinheiro e não promete sincronização bancária.',
  ],
  [
    'Quanto custa e por quanto tempo?',
    `O acesso custa ${MEU_DIN_DIN_OFFER.fullLabel}, com os três bônus incluídos. O preço e as condições também aparecem no checkout antes da confirmação da compra.`,
  ],
  [
    'Como recebo o acesso depois de pagar?',
    'O pagamento é feito no checkout da Kiwify. Após a aprovação, o acesso é liberado pelo e-mail informado na compra, com link para você definir sua senha.',
  ],
  [
    'E se eu não gostar?',
    'A compra conta com garantia de 7 dias, conforme as condições apresentadas na compra. O processo está descrito na página de reembolso.',
  ],
  [
    'Preciso cadastrar para conhecer o app?',
    'Não. Depois do simulador, você pode abrir a demo com dados fictícios, sem cadastro, para ver as telas reais do Meu Din Din.',
  ],
] as const

export function LandingPage({
  checkoutUrl,
  demoHref = '/demo',
}: {
  checkoutUrl: string | null
  demoHref?: string
}) {
  return (
    <main className="min-h-screen bg-[#f4fbf7] text-slate-950">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 font-extrabold tracking-tight"
          aria-label="Meu Din Din, página inicial"
        >
          <span
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-700 text-xl text-white"
            aria-hidden="true"
          >
            $
          </span>
          Meu Din Din
        </Link>
        <nav
          className="order-3 flex w-full items-center gap-1 overflow-x-auto whitespace-nowrap text-sm font-bold text-slate-700 lg:order-2 lg:w-auto lg:overflow-visible"
          aria-label="Navegação da página"
        >
          {[
            ['Como funciona', '#como-funciona'],
            ['Recursos', '#recursos'],
            ['Simulador', '#simulador'],
            ['Dúvidas', '#duvidas'],
          ].map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="rounded-full px-3 py-2 underline-offset-4 hover:bg-emerald-50 hover:text-emerald-900 hover:underline focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              {label}
            </a>
          ))}
        </nav>
        <nav className="order-2 flex items-center gap-2 text-sm font-bold lg:order-3" aria-label="Acesso">
          <Link
            className="rounded-full px-3 py-2 text-emerald-900 underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-emerald-700"
            href="/login"
          >
            Entrar
          </Link>
          <a
            className="rounded-full bg-emerald-700 px-4 py-2 text-white shadow-sm hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
            href="#oferta"
          >
            Ver a oferta
          </a>
        </nav>
      </header>

      {/* Primeira dobra: transformação + simulador como entrada da página. */}
      <section className="mx-auto w-full max-w-6xl px-5 pb-16 pt-4 sm:px-8 sm:pt-8">
        <div className="max-w-4xl">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-extrabold text-emerald-900 shadow-sm">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
            Sem planilha. Sem complicação.
          </p>
          <h1 className="max-w-3xl text-5xl font-black leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
            Menos aperto,{' '}
            <span className="text-emerald-700">mais folga.</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-700 sm:text-xl sm:leading-9">
            Contas, gastos e metas num só lugar — e o melhor: dinheiro no bolso.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#simulador"
              className="inline-flex items-center justify-center rounded-2xl bg-emerald-700 px-7 py-4 text-center font-extrabold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
            >
              Começar agora →
            </a>
            <a
              href="#como-funciona"
              className="inline-flex items-center justify-center rounded-2xl border-2 border-emerald-700 bg-white px-7 py-4 text-center font-extrabold text-emerald-900 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
            >
              Como funciona
            </a>
          </div>
          <p className="mt-4 text-sm font-bold text-slate-700">
            Acesso por {MEU_DIN_DIN_OFFER.fullLabel} · garantia de 7 dias · pagamento via Kiwify
          </p>
        </div>

        <div className="mt-8 scroll-mt-6" id="simulador">
          <MoneySimulator checkoutUrl={checkoutUrl} />
        </div>
      </section>

      <section id="recursos" className="scroll-mt-6 bg-white py-16">
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-wide text-emerald-800">
            Recursos
          </p>
          <h2 className="max-w-2xl text-3xl font-black tracking-tight sm:text-4xl">
            O simulador mostra o hoje. O Meu Din Din organiza o mês inteiro.
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {benefits.map((benefit) => (
              <article key={benefit.title} className="rounded-3xl border border-slate-200 p-6">
                <span className="material-symbols-outlined text-3xl text-emerald-700" aria-hidden="true">
                  {benefit.icon}
                </span>
                <h3 className="mt-4 text-lg font-black">{benefit.title}</h3>
                <p className="mt-2 leading-7 text-slate-700">{benefit.text}</p>
              </article>
            ))}
          </div>

          <h2
            id="como-funciona"
            className="mt-16 max-w-2xl scroll-mt-6 text-3xl font-black tracking-tight sm:text-4xl"
          >
            Como funciona
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.title} className="rounded-3xl bg-emerald-50 p-6">
                <h3 className="text-lg font-black text-emerald-950">{step.title}</h3>
                <p className="mt-2 leading-7 text-slate-700">{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Prova secundária: a demo real vem depois do simulador e dos benefícios. */}
      <section id="demo-prova" className="mx-auto grid w-full max-w-6xl scroll-mt-6 items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
            Quer ver por dentro antes de decidir?
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
            Abra a demo com as telas reais do app
          </h2>
          <p className="mt-4 leading-8 text-slate-700">
            A demonstração usa dados fictícios e abre sem cadastro. Você navega por Início, Saúde
            Financeira, Extrato, Pendências, Caixinhas, Metas, Teto de Gastos e Bônus do mesmo
            jeito que usaria no Meu Din Din.
          </p>
          <div className="mt-7">
            <DemoCta label="Abrir a demo sem cadastro" href={demoHref} />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-600">
            Nenhum valor da demo é real e nenhum dado seu é coletado nela.
          </p>
        </div>

        <div
          className="rounded-[2rem] border border-emerald-900/10 bg-white p-5 shadow-xl shadow-emerald-900/10"
          aria-label="Prévia da demo com dados fictícios"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                Exemplo fictício da demo
              </p>
              <h3 className="text-xl font-black">Pendências e categorias</h3>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
              Demo
            </span>
          </div>
          <ul className="mt-5 space-y-3">
            {demoPending.slice(0, 3).map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"
              >
                <span>
                  <span className="block font-bold">{item.label}</span>
                  <span className="text-xs font-medium text-slate-600">{item.due}</span>
                </span>
                <strong className="text-rose-800">-{formatDemoCurrency(item.amount)}</strong>
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-2" aria-label="Gastos fictícios por categoria">
            {demoCategories.slice(0, 3).map((item) => (
              <div key={item.name}>
                <div className="flex justify-between text-xs font-bold">
                  <span>{item.name}</span>
                  <span>{item.percent}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-600" style={{ width: `${item.percent}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="oferta" className="bg-emerald-950 py-16 text-white">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
              Oferta completa
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              Meu Din Din por {MEU_DIN_DIN_OFFER.fullLabel}
            </h2>
            <p className="mt-4 leading-8 text-emerald-50">
              Acesso às ferramentas de organização financeira — receitas, despesas, pendências,
              vencimentos, relatórios, Saúde Financeira, caixinhas, metas e teto de gastos — com
              os três bônus abaixo incluídos no menu Bônus após a liberação do acesso.
            </p>
            <div className="mt-7 grid gap-4">
              {BONUSES.map((bonus, index) => (
                <article key={bonus.id} className="rounded-3xl bg-white/10 p-5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                    Bônus {index + 1} · incluído
                  </p>
                  <h3 className="mt-1 text-lg font-black">{bonus.title}</h3>
                  <p className="mt-1 leading-7 text-emerald-50">{bonus.summary}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="h-fit rounded-[2rem] bg-white p-7 text-slate-950 shadow-2xl">
            <p className="text-sm font-extrabold uppercase tracking-wide text-emerald-800">
              Plano anual
            </p>
            <p className="mt-3 text-5xl font-black">
              {MEU_DIN_DIN_OFFER.priceLabel}
              <span className="text-lg font-bold"> por 12 meses</span>
            </p>
            <ul className="mt-5 space-y-2 font-semibold text-slate-700">
              <li>✓ App completo de organização financeira</li>
              <li>✓ 3 bônus práticos incluídos</li>
              <li>✓ Garantia de 7 dias</li>
              <li>✓ Pagamento via Kiwify</li>
              <li>✓ Acesso liberado pelo e-mail da compra</li>
            </ul>
            <div className="mt-7 flex flex-col gap-3">
              <CheckoutCta checkoutUrl={checkoutUrl} />
              <DemoCta label="Ver a demo antes de comprar" href={demoHref} />
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              No checkout da Kiwify serão pedidos os dados necessários para o pagamento e para
              liberar seu acesso pelo e-mail informado. Sem cadastro no Meu Din Din antes do
              pagamento.
            </p>
          </div>
        </div>
      </section>

      <section id="duvidas" className="mx-auto w-full max-w-6xl scroll-mt-6 px-5 py-16 sm:px-8">
        <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Dúvidas frequentes</h2>
        <div className="mt-8 grid gap-3 lg:grid-cols-2">
          {faqs.map(([question, answer]) => (
            <details key={question} className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
              <summary className="cursor-pointer font-black focus:outline-none focus:ring-2 focus:ring-emerald-700">
                {question}
              </summary>
              <p className="mt-3 leading-7 text-slate-700">{answer}</p>
            </details>
          ))}
        </div>

        <div className="mt-12 rounded-[2rem] bg-emerald-50 p-7 text-center sm:p-10">
          <h2 className="mx-auto max-w-2xl text-3xl font-black tracking-tight">
            Comece sabendo quanto pode gastar hoje. Continue com o mês inteiro sob controle.
          </h2>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <CheckoutCta checkoutUrl={checkoutUrl} />
            <a
              href="#simulador"
              className="inline-flex items-center justify-center rounded-2xl border-2 border-emerald-700 bg-white px-6 py-4 text-center font-extrabold text-emerald-900 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
            >
              Voltar ao simulador
            </a>
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-700">
            {MEU_DIN_DIN_OFFER.fullLabel} · garantia de 7 dias · pagamento via Kiwify
          </p>
        </div>
      </section>

      <footer className="border-t border-emerald-900/10 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-8 text-sm font-semibold text-slate-700 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Meu Din Din — organização financeira descomplicada.</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Links institucionais">
            <Link className="hover:text-emerald-800 hover:underline" href="/help">
              Ajuda
            </Link>
            <Link className="hover:text-emerald-800 hover:underline" href="/termos">
              Termos
            </Link>
            <Link className="hover:text-emerald-800 hover:underline" href="/privacidade">
              Privacidade
            </Link>
            <Link className="hover:text-emerald-800 hover:underline" href="/reembolso">
              Reembolso
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  )
}
