const UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const

/**
 * Preserva apenas parâmetros UTM da página atual no link de checkout.
 * Qualquer outro parâmetro (inclusive dados pessoais) fica de fora.
 */
export function withUtmParams(checkoutUrl: string, search: string): string {
  const url = new URL(checkoutUrl)
  const params = new URLSearchParams(search)
  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim()
    if (value) url.searchParams.set(key, value)
  }
  return url.toString()
}
