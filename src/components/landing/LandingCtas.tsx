'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { withUtmParams } from '@/lib/checkoutLink'
import { trackInitiateCheckout, type FbqFunction } from '@/lib/metaPixel'
import { MEU_DIN_DIN_OFFER } from '@/lib/offer'

function useCurrentSearch() {
  return useSyncExternalStore(
    () => () => {},
    () => window.location.search,
    () => '',
  )
}

const primaryClass =
  'inline-flex items-center justify-center rounded-2xl bg-emerald-700 px-6 py-4 text-center font-extrabold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2'
const secondaryClass =
  'inline-flex items-center justify-center rounded-2xl border-2 border-emerald-700 bg-white px-6 py-4 text-center font-extrabold text-emerald-900 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2'

/**
 * CTA de compra da landing. Com o checkout Kiwify ativo, vai direto para
 * ele preservando as UTMs e disparando InitiateCheckout (só nome do
 * produto, moeda e preço público — nenhum dado do simulador). Sem
 * checkout ativo, cai para o cadastro, como a landing fazia antes.
 */
export function CheckoutCta({
  checkoutUrl,
  label = `Quero organizar meu dinheiro — ${MEU_DIN_DIN_OFFER.fullLabel}`,
  className = primaryClass,
}: {
  checkoutUrl: string | null
  label?: string
  className?: string
}) {
  const search = useCurrentSearch()

  if (!checkoutUrl) {
    return (
      <Link href="/cadastro" className={className}>
        Começar por {MEU_DIN_DIN_OFFER.fullLabel}
      </Link>
    )
  }

  return (
    <a
      href={withUtmParams(checkoutUrl, search)}
      onClick={() => {
        const fbq = (window as Window & { fbq?: FbqFunction }).fbq
        trackInitiateCheckout(fbq)
      }}
      className={className}
    >
      {label}
    </a>
  )
}

/**
 * CTA para a demo/prova secundária. Na landing, abre /demo preservando as
 * UTMs; em /demo, aponta para a prévia na própria página (âncora), sem
 * recarregar a rota nem perder as UTMs da URL atual.
 */
export function DemoCta({
  label = 'Ver a demo sem cadastro',
  className = secondaryClass,
  href = '/demo',
}: {
  label?: string
  className?: string
  href?: string
}) {
  const search = useCurrentSearch()
  if (href.startsWith('#')) {
    return (
      <a href={href} className={className}>
        {label}
      </a>
    )
  }
  return (
    <Link href={withUtmParams(href, search)} className={className}>
      {label}
    </Link>
  )
}
