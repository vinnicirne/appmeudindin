import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { LandingPage } from '@/components/landing/LandingPage'
import { MetaPixel } from '@/components/marketing/MetaPixel'
import { kiwifyCheckoutUrlFromEnv } from '@/lib/kiwifyWebhook'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'

// A flag do checkout é lida no servidor a cada visita, como na demo:
// desligada, o CTA de compra não aponta para um checkout fechado.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Meu Din Din | Quanto você pode gastar hoje?',
  description: `Use o simulador gratuito para estimar quanto pode gastar hoje e organize receitas, despesas, pendências e vencimentos sem planilha complicada. Acesso por ${MEU_DIN_DIN_OFFER.fullLabel}, com garantia de 7 dias.`,
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Meu Din Din | Pare de chegar no fim do mês sem saber para onde o salário foi',
    description:
      'Simule quanto pode gastar hoje, veja a renda comprometida e acompanhe vencimentos, caixinhas e metas em um só lugar.',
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
      <LandingPage checkoutUrl={kiwifyCheckoutUrlFromEnv(process.env)} />
    </>
  )
}
