const UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const

/**
 * Preserva apenas parâmetros UTM da página atual no link de destino
 * (checkout externo ou caminho interno como `/demo`, para a atribuição
 * não se perder no caminho até a compra). Qualquer outro parâmetro
 * (inclusive dados pessoais) fica de fora.
 */
export function withUtmParams(destination: string, search: string): string {
  const isInternalPath = destination.startsWith('/')
  const url = new URL(destination, 'https://meudindin.invalid')
  const params = new URLSearchParams(search)
  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim()
    if (value) url.searchParams.set(key, value)
  }
  return isInternalPath ? `${url.pathname}${url.search}` : url.toString()
}
