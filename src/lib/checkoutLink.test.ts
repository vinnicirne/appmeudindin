import { describe, expect, it } from 'vitest'
import { withUtmParams } from './checkoutLink'

describe('withUtmParams', () => {
  it('preserva UTMs e descarta os demais parâmetros', () => {
    const url = withUtmParams(
      'https://pay.kiwify.com.br/JQayiF4',
      '?utm_source=meta&utm_medium=cpc&utm_campaign=meu-din-din-teste-50&email=alguem%40exemplo.com&fbclid=abc',
    )

    expect(url).toBe(
      'https://pay.kiwify.com.br/JQayiF4?utm_source=meta&utm_medium=cpc&utm_campaign=meu-din-din-teste-50',
    )
  })

  it('mantém a URL quando não há UTMs', () => {
    expect(withUtmParams('https://pay.kiwify.com.br/JQayiF4', '')).toBe(
      'https://pay.kiwify.com.br/JQayiF4',
    )
  })

  it('preserva UTMs também no caminho interno da demo', () => {
    expect(
      withUtmParams(
        '/demo',
        '?utm_source=meta&utm_medium=cpc&utm_content=simulador&email=alguem%40exemplo.com',
      ),
    ).toBe('/demo?utm_source=meta&utm_medium=cpc&utm_content=simulador')
    expect(withUtmParams('/demo', '')).toBe('/demo')
  })
})
