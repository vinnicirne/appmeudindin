import { describe, expect, it } from 'vitest'
import { buildFinancialDiagnosis, type DiagnosisTransaction } from './financialDiagnosis'

const categories = [
  { id: 'moradia', label: 'Moradia' },
  { id: 'mercado', label: 'Mercado' },
  { id: 'lazer', label: 'Lazer' },
]

let sequence = 0
function tx(partial: Partial<DiagnosisTransaction>): DiagnosisTransaction {
  sequence += 1
  return {
    id: String(sequence),
    date: '2026-12-05',
    description: 'Lançamento',
    category_id: 'mercado',
    type: 'EXPENSE',
    amount: 100,
    is_paid: true,
    ...partial,
  }
}

describe('buildFinancialDiagnosis', () => {
  it('calcula cenário saudável com nota explicada', () => {
    const result = buildFinancialDiagnosis({
      referenceDate: '2026-12-08',
      categories,
      transactions: [
        tx({ type: 'INCOME', amount: 5000, category_id: null, description: 'Salário' }),
        tx({ amount: 1500, category_id: 'moradia', description: 'Aluguel' }),
        tx({ amount: 800, category_id: 'mercado' }),
        tx({ amount: 200, category_id: 'lazer', date: '2026-12-20', is_paid: false }),
      ],
      budgets: [{ category_id: 'mercado', amount: 1000 }],
      goals: [{ title: 'Reserva', target_amount: 10000, current_amount: 5000 }],
      vaults: [{ name: 'Reserva', balance: 7500 }],
    })

    expect(result.status).toBe('ready')
    expect(result.metrics).toMatchObject({ income: 5000, expenses: 2500, surplus: 2500, committedPercent: 50 })
    expect(result.metrics.projectedMonthEndBalance).toBe(2500)
    expect(result.score).toBeGreaterThanOrEqual(90)
    expect(result.factors).toHaveLength(5)
    expect(result.topExpenses[0]).toMatchObject({ label: 'Moradia', amount: 1500 })
    expect(result.actions).toHaveLength(3)
  })

  it('identifica cenário apertado/negativo e prioriza ação', () => {
    const result = buildFinancialDiagnosis({
      referenceDate: '2026-12-08',
      categories,
      transactions: [
        tx({ type: 'INCOME', amount: 3000, category_id: null }),
        tx({ amount: 1800, category_id: 'moradia' }),
        tx({ amount: 1600, category_id: 'mercado', date: '2026-12-15', is_paid: false }),
      ],
    })

    expect(result.metrics.surplus).toBe(-400)
    expect(result.metrics.committedPercent).toBeCloseTo(113.3, 1)
    expect(result.score).toBeLessThan(40)
    expect(result.actions.some(action => action.title === 'Feche o rombo do mês')).toBe(true)
  })

  it('não inventa nota sem dados suficientes', () => {
    const result = buildFinancialDiagnosis({ referenceDate: '2026-12-08', transactions: [] })

    expect(result.status).toBe('insufficient')
    expect(result.score).toBeNull()
    expect(result.missing).toHaveLength(2)
    expect(result.actions[0].href).toBe('/add')
  })

  it('separa vencidas e próximos vencimentos', () => {
    const result = buildFinancialDiagnosis({
      referenceDate: '2026-12-08',
      categories,
      transactions: [
        tx({ type: 'INCOME', amount: 4000, category_id: null }),
        tx({ amount: 500, category_id: 'moradia', date: '2026-11-30', is_paid: false, description: 'Aluguel atrasado' }),
        tx({ amount: 120, date: '2026-12-10', is_paid: false, description: 'Internet' }),
        tx({ amount: 900, category_id: 'mercado' }),
      ],
    })

    expect(result.overdue).toHaveLength(1)
    expect(result.overdueTotal).toBe(500)
    expect(result.upcoming[0].description).toBe('Internet')
    expect(result.actions[0].title).toBe('Regularize as contas vencidas')
  })

  it('mede parcelas e comprometimento futuro', () => {
    const futureInstallments = Array.from({ length: 10 }, (_, index) => tx({
      amount: 300,
      date: `2027-${String(index + 1).padStart(2, '0')}-10`,
      is_paid: false,
      installments: { current: index + 2, total: 12 },
      description: `Parcela ${index + 2}/12`,
    }))
    const result = buildFinancialDiagnosis({
      referenceDate: '2026-12-08',
      categories,
      transactions: [
        tx({ type: 'INCOME', amount: 4000, category_id: null }),
        tx({ amount: 2000, category_id: 'moradia' }),
        ...futureInstallments,
      ],
    })

    expect(result.futureCommitment).toMatchObject({
      totalAfterThisMonth: 3000,
      installmentTotalAfterThisMonth: 3000,
      installmentCountAfterThisMonth: 10,
      percentOfIncome: 75,
    })
    expect(result.actions.some(action => action.title === 'Evite novas parcelas por enquanto')).toBe(true)
  })

  it('detecta teto estourado por categoria', () => {
    const result = buildFinancialDiagnosis({
      referenceDate: '2026-12-08',
      categories,
      transactions: [
        tx({ type: 'INCOME', amount: 5000, category_id: null }),
        tx({ amount: 900, category_id: 'lazer' }),
        tx({ amount: 1500, category_id: 'moradia' }),
      ],
      budgets: [{ category_id: 'lazer', amount: 500 }],
      goals: [{ target_amount: 1000, current_amount: 100 }],
    })

    expect(result.budgets.exceeded).toEqual([
      expect.objectContaining({ label: 'Lazer', limit: 500, spent: 900, excess: 400 }),
    ])
    expect(result.actions[0].href).toBe('/budgets')
    expect(result.factors.find(factor => factor.key === 'goalsAndBudgets')?.score).toBeLessThan(10)
  })
})
