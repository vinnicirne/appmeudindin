import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Página não encontrada | Meu DinDin',
}

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-black uppercase tracking-widest text-primary">Erro 404</p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-foreground">Página não encontrada</h1>
      <p className="mt-3 text-base leading-7 text-muted-foreground">
        O endereço pode ter mudado ou não existir. Volte para o início ou procure ajuda no suporte.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground transition-opacity hover:opacity-90">
          Voltar ao início
        </Link>
        <Link href="/help" className="rounded-xl border border-border bg-card px-5 py-3 font-bold text-foreground transition-colors hover:bg-muted">
          Ajuda e suporte
        </Link>
      </div>
    </main>
  )
}
