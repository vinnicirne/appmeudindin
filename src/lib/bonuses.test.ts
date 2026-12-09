import { describe, expect, it } from 'vitest'
import { BONUSES } from './bonuses'
import { isPublicRoute } from './publicRoutes'

describe('bônus incluídos', () => {
  it('entrega três guias completos sem valor monetário inventado', () => {
    expect(BONUSES).toHaveLength(3)
    expect(BONUSES.map((bonus) => bonus.title)).toEqual([
      'Plano de 7 dias para organizar o salário',
      'Mapa de vencimentos e dívidas',
      'Roteiro de 30 dias para montar reserva/caixinha',
    ])
    for (const bonus of BONUSES) {
      expect(bonus.sections.length).toBeGreaterThanOrEqual(4)
      expect(bonus.sections.every((section) => section.items.length >= 3)).toBe(true)
      expect(`${bonus.summary} ${bonus.outcome}`).not.toMatch(/R\$\s?\d/)
    }
  })

  it('mantém a área de bônus fora das rotas públicas', () => {
    expect(isPublicRoute('/bonus')).toBe(false)
  })
})
