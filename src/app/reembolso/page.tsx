import type { Metadata } from 'next'
import { InfoSection, PublicInfoPage, SUPPORT_WHATSAPP_URL } from '@/components/public/PublicInfoPage'

export const metadata: Metadata = {
  title: 'Reembolso | Meu DinDin',
  description: 'Como solicitar análise de cobrança ou reembolso no Meu DinDin.',
}

export default function RefundPage() {
  return (
    <PublicInfoPage
      title="Reembolso"
      description="Veja como pedir análise de uma cobrança do Meu DinDin. Última atualização: 9 de dezembro de 2026."
    >
      <InfoSection title="Como solicitar">
        <p>
          Chame o suporte pelo WhatsApp informando o e-mail usado no cadastro, a data da compra e o comprovante ou
          identificador do pagamento na plataforma em que a compra foi feita (Kiwify ou, nos fluxos internos que exibem essa opção, Mercado Pago). Não envie sua senha nem dados completos do cartão.
        </p>
        <a
          href={SUPPORT_WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Solicitar pelo WhatsApp
        </a>
      </InfoSection>

      <InfoSection title="Como a solicitação é analisada">
        <p>
          A compra conta com garantia de 7 dias, conforme as condições apresentadas no momento da compra. A equipe
          confere a conta, o pagamento e essas condições, além dos direitos previstos na legislação aplicável. Se o
          reembolso for aprovado, ele é processado pela plataforma em que a compra foi feita — Kiwify no checkout da
          Kiwify ou Mercado Pago apenas nos fluxos internos que exibem essa opção — e o prazo para aparecer depende do
          meio de pagamento e da instituição financeira.
        </p>
        <p>
          Cobrança duplicada, pagamento aprovado sem liberação do acesso ou erro comprovado de cobrança devem ser
          informados ao suporte assim que identificados para correção.
        </p>
      </InfoSection>

      <InfoSection title="Depois do reembolso">
        <p>
          Quando um pagamento é reembolsado ou cancelado, o acesso ao plano correspondente pode ser encerrado ou
          ajustado conforme o resultado da análise.
        </p>
      </InfoSection>
    </PublicInfoPage>
  )
}
