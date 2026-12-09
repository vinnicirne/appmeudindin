import { describe, expect, it } from 'vitest'
import { MEU_DIN_DIN_OFFER } from './offer'

describe('oferta pública', () => {
  it('mantém o preço por 12 meses do teste centralizado', () => {
    expect(MEU_DIN_DIN_OFFER.price).toBe(67)
    expect(MEU_DIN_DIN_OFFER.fullLabel).toBe('R$ 67 por 12 meses')
  })
})
