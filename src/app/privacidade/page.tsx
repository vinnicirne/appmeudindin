import type { Metadata } from 'next'
import { InfoSection, PublicInfoPage, SUPPORT_WHATSAPP_URL } from '@/components/public/PublicInfoPage'

export const metadata: Metadata = {
  title: 'Privacidade | Meu DinDin',
  description: 'Como o Meu DinDin trata dados pessoais.',
}

export default function PrivacyPage() {
  return (
    <PublicInfoPage
      title="Privacidade"
      description="Resumo claro dos dados usados para operar sua conta no Meu DinDin. Última atualização: 8 de dezembro de 2026."
    >
      <InfoSection title="Dados que podemos tratar">
        <ul className="list-disc space-y-2 pl-5">
          <li>Dados de cadastro, como nome, e-mail e telefone/WhatsApp informados por você.</li>
          <li>Dados financeiros que você registra, como lançamentos, categorias, metas, caixinhas e limites.</li>
          <li>Dados do plano e do pagamento necessários para confirmar e liberar o acesso.</li>
          <li>Dados técnicos e de dispositivo necessários para segurança, funcionamento e notificações, quando você as ativa.</li>
        </ul>
      </InfoSection>

      <InfoSection title="Para que usamos">
        <p>
          Usamos esses dados para criar e proteger sua conta, mostrar seus relatórios, processar o plano contratado,
          enviar comunicações necessárias ao serviço, prestar suporte e melhorar a estabilidade e a segurança da plataforma.
        </p>
      </InfoSection>

      <InfoSection title="Fornecedores">
        <p>
          Para operar o serviço, dados podem ser tratados por fornecedores de infraestrutura, autenticação, hospedagem,
          notificações e pagamento, incluindo Supabase, Vercel, Firebase e Mercado Pago, conforme a função de cada um.
          Não vendemos seus dados pessoais.
        </p>
      </InfoSection>

      <InfoSection title="Segurança e retenção">
        <p>
          Adotamos medidas técnicas e organizacionais compatíveis com o serviço para reduzir acessos não autorizados.
          Mantemos os dados enquanto a conta estiver ativa e pelo período necessário para cumprir obrigações legais,
          resolver disputas e manter registros de pagamento e segurança.
        </p>
      </InfoSection>

      <InfoSection title="Seus direitos">
        <p>
          Você pode solicitar informações, correção ou exclusão de dados pessoais, observadas as hipóteses em que a
          legislação permite ou exige a manutenção de registros. Para fazer uma solicitação, fale com o{' '}
          <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noreferrer" className="font-bold text-primary hover:underline">suporte pelo WhatsApp</a>{' '}
          informando o e-mail da conta. Nunca envie sua senha.
        </p>
      </InfoSection>
    </PublicInfoPage>
  )
}
