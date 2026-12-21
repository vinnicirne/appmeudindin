import { describe, expect, it } from 'vitest'
import {
  buildCategorySpending,
  recentSpendingMonths,
  resolveSpendingMonth,
  spendingMonthPeriod,
} from './categorySpending'

const categories = [
  { id: 'moradia', slug: 'moradia', label: 'Moradia', color: 'bg-blue-500' },
  { id: 'mercado', slug: 'mercado', label: 'Mercado', color: '#f59e0b' },
  { id: 'lazer', slug: 'lazer', label: 'Lazer' },
  { id: 'transporte', slug: 'transporte', label: 'Transporte' },
]

const expense = (category_id: string | null, amount: number) => ({
  category_id,
  type: 'EXPENSE',
  amount,
})

describe('buildCategorySpending', () => {
  it('ordena da maior para a menor com porcentagem e valor', () => {
    const result = buildCategorySpending(
      [expense('mercado', 300), expense('moradia', 500), expense('lazer', 200), expense('mercado', 100)],
      categories,
    )
    expect(result.total).toBe(1100)
    expect(result.items.map(item => item.label)).toEqual(['Moradia', 'Mercado', 'Lazer'])
    expect(result.items[0].amount).toBe(500)
    expect(result.items[0].share).toBeCloseTo(500 / 1100)
    expect(result.slices).toHaveLength(3)
  })

  it('ignora receitas, valores zerados e negativos', () => {
    const result = buildCategorySpending(
      [
        { category_id: 'moradia', type: 'INCOME', amount: 5000 },
        expense('moradia', 0),
        expense('lazer', -50),
        expense('mercado', 100),
      ],
      categories,
    )
    expect(result.total).toBe(100)
    expect(result.items).toHaveLength(1)
  })

  it('retorna vazio sem despesas', () => {
    expect(buildCategorySpending([], categories)).toEqual({ total: 0, items: [], slices: [] })
  })

  it('agrupa categorias pequenas em Outros na pizza, mantendo a lista completa', () => {
    const small = Array.from({ length: 5 }, (_, index) => ({
      id: `pequena-${index}`,
      label: `Pequena ${index}`,
    }))
    const result = buildCategorySpending(
      [
        expense('moradia', 900),
        expense('mercado', 60),
        ...small.map(category => expense(category.id, 8)),
      ],
      [...categories, ...small],
    )
    // Lista completa, com valor de cada categoria pequena visível.
    expect(result.items).toHaveLength(7)
    expect(result.items.filter(item => item.sliceId === 'outros')).toHaveLength(5)
    const others = result.slices.find(slice => slice.id === 'outros')
    expect(others?.label).toBe('Outros')
    expect(others?.amount).toBe(40)
    expect(others?.share).toBeCloseTo(40 / 1000)
    expect(result.slices.map(slice => slice.label)).toEqual(['Moradia', 'Mercado', 'Outros'])
  })

  it('não cria Outros para uma única categoria pequena', () => {
    const result = buildCategorySpending([expense('moradia', 990), expense('lazer', 10)], categories)
    expect(result.slices.map(slice => slice.label)).toEqual(['Moradia', 'Lazer'])
  })

  it('usa a cor da categoria quando existe e paleta quando não existe', () => {
    const result = buildCategorySpending([expense('moradia', 100), expense('mercado', 90), expense('lazer', 80)], categories)
    expect(result.items[0].color).toBe('#3b82f6')
    expect(result.items[1].color).toBe('#f59e0b')
    expect(result.items[2].color).toMatch(/^#/)
  })

  it('rotula lançamento sem categoria', () => {
    const result = buildCategorySpending([expense(null, 50)], categories)
    expect(result.items[0].label).toBe('Sem categoria')
  })
})

describe('meses do filtro', () => {
  it('valida mês e barra futuro ou formato inválido', () => {
    expect(resolveSpendingMonth('2026-11', '2026-12')).toBe('2026-11')
    expect(resolveSpendingMonth('2027-01', '2026-12')).toBe('2026-12')
    expect(resolveSpendingMonth('dezembro', '2026-12')).toBe('2026-12')
    expect(resolveSpendingMonth(undefined, '2026-12')).toBe('2026-12')
  })

  it('calcula o período do mês, incluindo fevereiro bissexto', () => {
    expect(spendingMonthPeriod('2026-12')).toEqual({ start: '2026-12-01', end: '2026-12-31' })
    expect(spendingMonthPeriod('2028-02')).toEqual({ start: '2028-02-01', end: '2028-02-29' })
  })

  it('lista os últimos meses atravessando o ano', () => {
    expect(recentSpendingMonths('2026-02', 4)).toEqual(['2026-02', '2026-01', '2025-12', '2025-11'])
  })
})
