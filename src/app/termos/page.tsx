import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoSection, PublicInfoPage, SUPPORT_WHATSAPP_URL } from '@/components/public/PublicInfoPage'

export const metadata: Metadata = {
  title: 'Termos de uso | Meu DinDin',
  description: 'Regras de uso do Meu DinDin.',
}

export default function TermsPage() {
  return (
    <PublicInfoPage
      title="Termos de uso"
      description="Estas regras explicam, de forma simples, como o Meu DinDin deve ser usado. Última atualização: 9 de dezembro de 2026."
    >
      <InfoSection title="1. O serviço">
        <p>
          O Meu DinDin é uma ferramenta de organização financeira pessoal. Ele permite registrar receitas, despesas,
          categorias, metas, caixinhas, limites e relatórios a partir das informações inseridas pelo usuário.
        </p>
        <p>
          O serviço não é banco, instituição financeira, consultoria de investimentos nem substitui orientação
          profissional contábil, jurídica ou financeira.
        </p>
      </InfoSection>

      <InfoSection title="2. Conta e segurança">
        <p>
          Você é responsável por manter seus dados de acesso em sigilo e por informar dados corretos no cadastro.
          Avise o suporte se suspeitar de uso não autorizado da sua conta.
        </p>
      </InfoSection>

      <InfoSection title="3. Planos e pagamento">
        <p>
          Preço, período e condições do plano são os exibidos na tela de pagamento antes da confirmação da compra.
          Na compra feita pelo checkout da Kiwify, o pagamento é processado pela Kiwify e o acesso contratado é de
          12 meses. O Mercado Pago processa apenas pagamentos iniciados em fluxos internos do Meu Din Din que exibam
          essa opção; ele não é o processador da compra feita no checkout da Kiwify.
        </p>
        <p>
          No checkout serão solicitados os dados necessários ao pagamento e à liberação do acesso. Após a aprovação,
          o acesso é liberado pelo e-mail informado na compra, com link para definir a senha. A compra conta com
          garantia de 7 dias, conforme as condições apresentadas na compra e o processo descrito na página de{' '}
          <Link href="/reembolso" className="font-bold text-primary hover:underline">reembolso</Link>.
        </p>
      </InfoSection>

      <InfoSection title="4. Uso permitido">
        <p>
          Não é permitido usar o serviço para fraude, acesso indevido a contas de terceiros, tentativa de burlar
          pagamentos, sobrecarga intencional da plataforma ou qualquer atividade ilícita. Contas envolvidas em abuso
          podem ser limitadas ou encerradas, respeitados os direitos aplicáveis.
        </p>
      </InfoSection>

      <InfoSection title="5. Disponibilidade e informações">
        <p>
          Trabalhamos para manter o serviço disponível e correto, mas podem ocorrer manutenções, falhas de conexão ou
          indisponibilidade de fornecedores. Relatórios e previsões dependem dos lançamentos feitos pelo usuário e não
          garantem resultado financeiro.
        </p>
      </InfoSection>

      <InfoSection title="6. Privacidade e contato">
        <p>
          O tratamento de dados pessoais é descrito na <Link href="/privacidade" className="font-bold text-primary hover:underline">política de privacidade</Link>.
          Para dúvidas sobre estes termos, fale com o <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noreferrer" className="font-bold text-primary hover:underline">suporte pelo WhatsApp</a>.
        </p>
      </InfoSection>
    </PublicInfoPage>
  )
}
