import { describe, expect, it } from 'vitest'
import {
  resolveTransactionCategoryPreferences,
  selectedCategoriesVersion,
} from './transactionCategoryPreferences'

describe('preferências de categorias', () => {
  const active = ['alimentacao', 'transporte', 'salario']

  it('conta sem preferência salva começa com categorias ativas selecionadas', () => {
    expect(resolveTransactionCategoryPreferences(null, active)).toEqual(active)
  })

  it('preserva seleção vazia intencional já salva', () => {
    expect(resolveTransactionCategoryPreferences([selectedCategoriesVersion], active)).toEqual([])
  })

  it('preserva seleção salva e interpreta lista legada de ocultas', () => {
    expect(resolveTransactionCategoryPreferences([selectedCategoriesVersion, 'salario'], active)).toEqual(['salario'])
    expect(resolveTransactionCategoryPreferences(['transporte'], active)).toEqual(['alimentacao', 'salario'])
  })
})
