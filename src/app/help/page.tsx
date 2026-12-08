import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoSection, PublicInfoPage, SUPPORT_WHATSAPP_URL } from '@/components/public/PublicInfoPage'

export const metadata: Metadata = {
  title: 'Ajuda e suporte | Meu DinDin',
  description: 'Respostas rápidas e canal de suporte do Meu DinDin.',
}

const faqs = [
  {
    question: 'Como recupero minha senha?',
    answer: 'Na tela de login, toque em “Esqueceu a senha?” e informe o e-mail da conta. Você receberá um link para criar uma nova senha.',
  },
  {
    question: 'Paguei, mas meu acesso ainda não liberou. O que faço?',
    answer: 'Aguarde alguns instantes e entre novamente com o mesmo e-mail usado no cadastro. Se o plano continuar pendente, fale com o suporte informando o e-mail da conta e o comprovante ou identificador do pagamento, sem enviar sua senha.',
  },
  {
    question: 'Qual é a diferença entre pendente e liquidado?',
    answer: 'Pendente é um lançamento ainda não pago ou recebido. Liquidado é um lançamento já confirmado como pago ou recebido.',
  },
  {
    question: 'Como escolho quais categorias aparecem em novos lançamentos?',
    answer: 'Acesse “Minhas categorias”, marque as categorias e subcategorias desejadas e salve a seleção. Contas novas começam com as categorias ativas disponíveis.',
  },
  {
    question: 'Como ativo as notificações?',
    answer: 'No perfil, abra “Notificações” e siga o estado mostrado para este dispositivo. Se a permissão estiver bloqueada, será necessário liberá-la nas configurações do navegador ou do aparelho. Em iPhone/iPad, abra o Meu DinDin instalado na Tela de Início.',
  },
  {
    question: 'Como exporto meus lançamentos?',
    answer: 'Use a opção de exportação disponível nas telas de lançamentos ou relatórios. Confira o período e os filtros antes de gerar o arquivo.',
  },
]

export default function HelpPage() {
  return (
    <PublicInfoPage
      title="Ajuda e suporte"
      description="Encontre respostas rápidas para acesso, pagamento, categorias, notificações e uso diário do Meu DinDin."
    >
      <InfoSection title="Perguntas frequentes">
        <div className="space-y-3">
          {faqs.map((faq) => (
            <details key={faq.question} className="rounded-2xl border border-border/60 bg-background p-4">
              <summary className="cursor-pointer font-bold text-foreground">{faq.question}</summary>
              <p className="mt-2">{faq.answer}</p>
            </details>
          ))}
        </div>
      </InfoSection>

      <InfoSection title="Falar com o suporte">
        <p>
          Se a resposta não estiver acima, chame o suporte pelo WhatsApp. Informe o e-mail da conta e descreva o problema.
          Nunca envie sua senha.
        </p>
        <a
          href={SUPPORT_WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Chamar no WhatsApp
        </a>
        <p>
          Para dúvidas sobre cobrança, consulte também a página de <Link href="/reembolso" className="font-bold text-primary hover:underline">reembolso</Link>.
        </p>
      </InfoSection>
    </PublicInfoPage>
  )
}
