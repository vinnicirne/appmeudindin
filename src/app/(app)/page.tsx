import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { LandingPage } from '@/components/landing/LandingPage'
import { MetaPixel } from '@/components/marketing/MetaPixel'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'

export const metadata: Metadata = {
  title: 'Meu Din Din | Veja para onde seu dinheiro está indo',
  description: `Organize receitas, despesas, pendências e vencimentos sem planilha complicada. Veja a demo sem cadastro. Plano anual por ${MEU_DIN_DIN_OFFER.fullLabel}.`,
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Meu Din Din | Controle financeiro descomplicado',
    description: 'Veja para onde seu dinheiro está indo e acompanhe pendências e vencimentos em um só lugar.',
    url: 'https://meudindinapp.vercel.app',
    siteName: 'Meu Din Din',
    locale: 'pt_BR',
    type: 'website',
  },
}

export default async function RootPage() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) redirect('/app')
  } catch (error) {
    if (error && typeof error === 'object' && 'digest' in error && String(error.digest).startsWith('NEXT_REDIRECT')) throw error
  }
  return (
    <>
      <MetaPixel page="landing" />
      <LandingPage />
    </>
  )
}
