import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_META_PIXEL_ID,
  initiateCheckoutParams,
  isMetaPixelPath,
  metaPixelBootstrapScript,
  metaPixelPageScript,
  resolveMetaPixelId,
  trackInitiateCheckout,
  trackMetaEvent,
  viewContentParams,
} from './metaPixel'

describe('configuração do Meta Pixel', () => {
  it('usa o pixel do Meu Din Din sem env var configurada', () => {
    expect(resolveMetaPixelId(undefined)).toBe('1867731587501246')
    expect(resolveMetaPixelId('')).toBe(DEFAULT_META_PIXEL_ID)
    expect(resolveMetaPixelId('  ')).toBe(DEFAULT_META_PIXEL_ID)
  })

  it('aceita um ID válido configurado por env var', () => {
    expect(resolveMetaPixelId('123456789012345')).toBe('123456789012345')
  })

  it('permite desligar explicitamente e recusa valor inválido', () => {
    expect(resolveMetaPixelId('off')).toBeNull()
    expect(resolveMetaPixelId('disabled')).toBeNull()
    expect(resolveMetaPixelId('nao-e-um-id')).toBeNull()
    expect(resolveMetaPixelId('123')).toBeNull()
  })

  it('só permite páginas públicas de marketing', () => {
    expect(isMetaPixelPath('/')).toBe(true)
    expect(isMetaPixelPath('/demo')).toBe(true)
    for (const path of [
      '/login',
      '/cadastro',
      '/paywall',
      '/app',
      '/saude-financeira',
      '/transactions',
      '/privacidade',
      null,
      undefined,
    ]) {
      expect(isMetaPixelPath(path)).toBe(false)
    }
  })
})

describe('eventos do Meta Pixel', () => {
  it('ViewContent e InitiateCheckout usam a oferta pública de R$ 67', () => {
    for (const params of [viewContentParams(), initiateCheckoutParams()]) {
      expect(params).toEqual({
        content_name: 'Meu Din Din',
        content_type: 'product',
        currency: 'BRL',
        value: 67,
      })
    }
  })

  it('dispara pelo fbq quando ele existe', () => {
    const fbq = vi.fn()
    expect(trackMetaEvent('PageView', undefined, fbq)).toBe(true)
    expect(fbq).toHaveBeenCalledWith('track', 'PageView')

    expect(trackInitiateCheckout(fbq)).toBe(true)
    expect(fbq).toHaveBeenCalledWith(
      'track',
      'InitiateCheckout',
      initiateCheckoutParams(),
    )
  })

  it('não lança erro nem bloqueia sem fbq ou com fbq quebrado', () => {
    expect(trackMetaEvent('PageView', undefined, undefined)).toBe(false)
    expect(
      trackMetaEvent('PageView', undefined, () => {
        throw new Error('bloqueado')
      }),
    ).toBe(false)
  })

  it('bootstrap inicializa o pixel sem evento de compra', () => {
    const script = metaPixelBootstrapScript(DEFAULT_META_PIXEL_ID)
    expect(script).toContain('connect.facebook.net/en_US/fbevents.js')
    expect(script).toContain(`fbq('init','${DEFAULT_META_PIXEL_ID}')`)
    expect(script).toContain(`fbq('set','autoConfig',false,`)
    expect(script).not.toContain('Purchase')
    expect(metaPixelBootstrapScript('invalido')).toBe('')
  })

  it('scripts da landing e da demo disparam PageView e ViewContent da oferta', () => {
    const landing = metaPixelPageScript(DEFAULT_META_PIXEL_ID, {
      viewContent: true,
    })
    expect(landing).toContain(`fbq('track','PageView')`)
    expect(landing).toContain(`fbq('track','ViewContent',`)
    expect(landing).toContain('"value":67')
    expect(landing).toContain('"currency":"BRL"')
    expect(landing).not.toContain('Purchase')
    expect(landing).not.toContain('InitiateCheckout')

    const demo = metaPixelPageScript(DEFAULT_META_PIXEL_ID, {
      viewContent: true,
    })
    expect(demo).toContain(`fbq('track','PageView')`)
    expect(demo).toContain(`fbq('track','ViewContent',`)
    expect(demo).toContain('"value":67')
    expect(demo).toContain('"currency":"BRL"')
    expect(demo).not.toContain('Purchase')
    expect(demo).not.toContain('InitiateCheckout')
    expect(metaPixelPageScript('invalido', { viewContent: true })).toBe('')
  })
})
