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
      description="Resumo claro dos dados usados para operar sua conta no Meu DinDin. Última atualização: 9 de dezembro de 2026."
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

      <InfoSection title="Cookies e medição de campanhas">
        <p>
          Nas páginas públicas de apresentação do Meu Din Din (a página inicial e a demonstração), usamos o Meta
          Pixel, da Meta Platforms, para medir visitas e interesse pelo plano e avaliar campanhas de divulgação.
          Essa ferramenta pode usar cookies e identificadores do navegador e recebe eventos como a visualização
          dessas páginas e o nome e o preço público do plano. Não instalamos o Meta Pixel nas telas de login,
          cadastro ou na área da sua conta, e não enviamos a ele seus dados de cadastro nem os valores e
          lançamentos que você registra. Você pode bloquear ou apagar cookies nas configurações do seu navegador;
          isso pode limitar a medição, mas não impede o uso do Meu Din Din.
        </p>
      </InfoSection>

      <InfoSection title="Fornecedores">
        <p>
          Para operar o serviço, dados podem ser tratados por fornecedores de infraestrutura, autenticação, hospedagem,
          notificações e pagamento, incluindo Supabase, Vercel e Firebase. Na compra pelo checkout da Kiwify, os dados
          informados para pagamento e liberação do acesso podem ser tratados pela Kiwify. O Mercado Pago pode tratar
          dados apenas de pagamentos iniciados em fluxos internos do Meu Din Din que exibam essa opção. Nas páginas
          públicas descritas acima, a Meta Platforms trata os dados de medição de campanhas. Não vendemos seus dados
          pessoais.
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
