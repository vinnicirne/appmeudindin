import Script from 'next/script'
import { META_PIXEL_ID, metaPixelPageScript } from '@/lib/metaPixel'

/**
 * Meta Pixel somente nas páginas públicas de marketing. Este componente só
 * é montado na landing (`/`) e na demo (`/demo`), ambas com PageView e
 * ViewContent da oferta pública — nunca em login, cadastro, paywall ou
 * área autenticada/financeira.
 */
export function MetaPixel({
  page,
}: {
  page: 'landing' | 'demo'
}) {
  if (!META_PIXEL_ID) return null

  return (
    <Script id={`meta-pixel-${page}`} strategy="afterInteractive">
      {metaPixelPageScript(META_PIXEL_ID, {
        viewContent: true,
      })}
    </Script>
  )
}
