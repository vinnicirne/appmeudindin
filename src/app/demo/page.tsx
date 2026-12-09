import type { Metadata } from 'next'
import { DemoClient } from '@/components/demo/DemoClient'
import { MetaPixel } from '@/components/marketing/MetaPixel'
import { kiwifyCheckoutUrlFromEnv } from '@/lib/kiwifyWebhook'

// A flag do checkout é lida no servidor a cada visita: desligada, o CTA
// de compra some em vez de apontar para um checkout fechado.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Demo do Meu Din Din | Dados fictícios, sem cadastro',
  description: 'Conheça o Meu Din Din com dados fictícios: resumo, pendências, categorias, metas e caixinha, sem precisar cadastrar.',
  alternates: { canonical: '/demo' },
  openGraph: {
    title: 'Demo do Meu Din Din',
    description: 'Veja como organizar receitas, despesas e pendências com dados fictícios, sem cadastro.',
    url: 'https://meudindinapp.vercel.app/demo',
    type: 'website',
    locale: 'pt_BR',
  },
}

export default function DemoPage() {
  return (
    <>
      <MetaPixel page="demo" />
      <DemoClient checkoutUrl={kiwifyCheckoutUrlFromEnv(process.env)} />
    </>
  )
}
