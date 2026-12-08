import Link from 'next/link'
import type { ReactNode } from 'react'

export const SUPPORT_WHATSAPP_URL =
  'https://api.whatsapp.com/send?phone=5521974976130&text=Ol%C3%A1!%20Preciso%20de%20ajuda%20com%20o%20Meu%20DinDin.'

export function PublicInfoPage({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 space-y-3">
        <Link href="/login" className="text-sm font-bold text-primary hover:underline">
          Meu DinDin
        </Link>
        <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl">{title}</h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground">{description}</p>
      </header>

      <div className="space-y-8 rounded-3xl border border-border/60 bg-card p-5 shadow-sm sm:p-8">
        {children}
      </div>

      <footer className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-muted-foreground">
        <Link href="/help" className="hover:text-foreground hover:underline">Ajuda e suporte</Link>
        <Link href="/termos" className="hover:text-foreground hover:underline">Termos de uso</Link>
        <Link href="/privacidade" className="hover:text-foreground hover:underline">Privacidade</Link>
        <Link href="/reembolso" className="hover:text-foreground hover:underline">Reembolso</Link>
        <Link href="/login" className="hover:text-foreground hover:underline">Entrar</Link>
      </footer>
    </main>
  )
}

export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      <div className="space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
    </section>
  )
}
