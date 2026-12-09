import type { Metadata } from 'next'
import { BONUSES } from '@/lib/bonuses'

export const metadata: Metadata = {
  title: 'Bônus | Meu DinDin',
  description: 'Guias práticos incluídos no acesso ao Meu Din Din.',
}

export default function BonusesPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-4 pb-24 sm:px-6 sm:pb-6 lg:px-8 lg:py-6">
      <header>
        <h1 className="text-xl font-bold tracking-tight sm:text-3xl">Bônus</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Guias práticos incluídos no seu acesso para usar junto com o Meu Din Din.
        </p>
      </header>

      {BONUSES.map((bonus, index) => (
        <article key={bonus.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            Bônus {index + 1}
          </p>
          <h2 className="mt-1 text-lg font-bold tracking-tight sm:text-2xl">{bonus.title}</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{bonus.summary}</p>
          <p className="mt-3 rounded-xl bg-emerald-500/10 p-3 text-sm font-medium leading-6 text-foreground">
            {bonus.outcome}
          </p>

          <div className="mt-5 grid gap-3">
            {bonus.sections.map((section) => (
              <details key={section.title} className="rounded-2xl border border-border/60 bg-background p-4">
                <summary className="cursor-pointer font-bold text-foreground">{section.title}</summary>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </article>
      ))}

      <p className="text-xs leading-5 text-muted-foreground">
        Conteúdo de organização financeira. Ele não promete resultado, rendimento ou eliminação de dívidas e não
        substitui orientação profissional quando ela for necessária.
      </p>
    </main>
  )
}
