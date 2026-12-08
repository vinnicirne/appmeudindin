export const dynamic = 'force-dynamic';
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import PaywallClient from './PaywallClient'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'
import { kiwifyCheckoutUrlFromEnv } from '@/lib/kiwifyWebhook'

export default async function PaywallPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/cadastro')
  }

  const { data: userData } = await supabase
    .from('users')
    .select('plan_status, name, email, expires_at')
    .eq('id', user.id)
    .single()

  const accessExpired =
    userData?.expires_at != null && new Date(userData.expires_at) <= new Date()
  if (userData?.plan_status === 'active' && !accessExpired) {
    redirect('/app')
  }

  // Busca todos os planos ativos configurados no /admin
  const { data: activePlans } = await supabase
    .from('plans')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  const plans = activePlans && activePlans.length > 0 ? activePlans : [
    {
      id: 'default',
      name: 'Plano Anual Oficial',
      price: MEU_DIN_DIN_OFFER.price,
      interval: 'year',
      description: 'Acesso ilimitado a todas as ferramentas por 1 ano.',
      badge: 'MAIS POPULAR'
    }
  ]

  // CTA Kiwify somente com flag ligada, URL exata do produto e preço exibido
  // igual ao checkout (R$ 67). Desligado por padrão: Mercado Pago intacto.
  const kiwifyCheckoutUrl =
    plans.length === 1 && Number(plans[0].price) === MEU_DIN_DIN_OFFER.price
      ? kiwifyCheckoutUrlFromEnv(process.env)
      : null

  return (
    <>
      {kiwifyCheckoutUrl && (
        <div className="mx-auto w-full max-w-md px-4 pt-6 sm:px-6">
          <a
            href={kiwifyCheckoutUrl}
            className="block rounded-2xl bg-primary px-4 py-3.5 text-center text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25"
          >
            Pagar com Pix ou cartão na Kiwify ({MEU_DIN_DIN_OFFER.fullLabel})
          </a>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Use o mesmo e-mail da sua conta para liberar o acesso automaticamente.
            Ou pague pelo Mercado Pago abaixo.
          </p>
        </div>
      )}
      <PaywallClient
        userId={user.id}
        userEmail={userData?.email || user.email || ''}
        userName={userData?.name || ''}
        plans={plans}
      />
    </>
  )
}
