import type { Metadata } from 'next'
import { LandingPage } from '@/components/landing/LandingPage'
import { MetaPixel } from '@/components/marketing/MetaPixel'
import { kiwifyCheckoutUrlFromEnv } from '@/lib/kiwifyWebhook'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'

// A flag do checkout é lida no servidor a cada visita: desligada, o CTA
// de compra some em vez de apontar para um checkout fechado.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Meu Din Din | Menos aperto, mais folga',
  description: `Use o simulador para estimar quanto pode gastar hoje e organize contas, gastos e metas num só lugar. Acesso por ${MEU_DIN_DIN_OFFER.fullLabel}, com garantia de 7 dias.`,
  alternates: { canonical: '/demo' },
  openGraph: {
    title: 'Meu Din Din | Menos aperto, mais folga',
    description:
      'Contas, gastos e metas num só lugar — e o melhor: dinheiro no bolso. Simule quanto pode gastar hoje.',
    url: 'https://meudindinapp.vercel.app/demo',
    siteName: 'Meu Din Din',
    type: 'website',
    locale: 'pt_BR',
  },
}

export default function DemoPage() {
  return (
    <>
      <MetaPixel page="demo" />
      <LandingPage checkoutUrl={kiwifyCheckoutUrlFromEnv(process.env)} demoHref="#demo-prova" />
    </>
  )
}
