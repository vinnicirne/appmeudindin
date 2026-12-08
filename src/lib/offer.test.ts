import { describe, expect, it } from 'vitest'
import { MEU_DIN_DIN_OFFER } from './offer'

describe('oferta pública', () => {
  it('mantém o preço anual atual centralizado', () => {
    expect(MEU_DIN_DIN_OFFER.price).toBe(37)
    expect(MEU_DIN_DIN_OFFER.fullLabel).toBe('R$ 37 por ano')
  })
})
