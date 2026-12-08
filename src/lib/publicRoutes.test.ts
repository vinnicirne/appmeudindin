import { describe, expect, it } from 'vitest'
import { isPublicRoute } from './publicRoutes'

describe('rotas públicas', () => {
  it('libera páginas de confiança e autenticação por caminho exato', () => {
    expect(isPublicRoute('/help')).toBe(true)
    expect(isPublicRoute('/termos')).toBe(true)
    expect(isPublicRoute('/privacidade')).toBe(true)
    expect(isPublicRoute('/reembolso')).toBe(true)
    expect(isPublicRoute('/login')).toBe(true)
    expect(isPublicRoute('/')).toBe(true)
    expect(isPublicRoute('/demo')).toBe(true)
  })

  it('não libera área autenticada nem prefixos parecidos', () => {
    expect(isPublicRoute('/app')).toBe(false)
    expect(isPublicRoute('/demo/extra')).toBe(false)
    expect(isPublicRoute('/profile')).toBe(false)
    expect(isPublicRoute('/help-malicioso')).toBe(false)
    expect(isPublicRoute('/termos/extra')).toBe(false)
    expect(isPublicRoute('/login-extra')).toBe(false)
  })

  it('mantém webhook do Mercado Pago público apenas no segmento esperado', () => {
    expect(isPublicRoute('/api/webhooks/mercadopago')).toBe(true)
    expect(isPublicRoute('/api/webhooks-malicioso')).toBe(false)
  })
})
