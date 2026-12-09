import { describe, expect, it } from 'vitest'
import { buildDemoDiagnosis, demoCategories, demoPending, demoSummary } from './demoData'

describe('dados da demo', () => {
  it('usa valores fictícios consistentes', () => {
    expect(demoSummary.income).toBeGreaterThan(demoSummary.expenses)
    expect(demoPending.length).toBeGreaterThan(0)
    expect(demoCategories.reduce((sum, item) => sum + item.percent, 0)).toBe(100)
  })

  it('calcula o diagnóstico fictício com o motor existente', () => {
    const diagnosis = buildDemoDiagnosis('2026-12-09')

    expect(diagnosis.status).toBe('ready')
    expect(diagnosis.score).not.toBeNull()
    expect(diagnosis.metrics.income).toBe(demoSummary.income)
    expect(diagnosis.metrics.expenses).toBe(demoSummary.expenses)
    expect(diagnosis.metrics.committedPercent).toBeCloseTo(68.2, 1)
    expect(diagnosis.metrics.projectedMonthEndBalance).toBeCloseTo(1334.6, 2)
    expect(diagnosis.topExpenses[0]?.label).toBe('Moradia')
    expect(diagnosis.actions).toHaveLength(3)
    expect(diagnosis.overdue).toHaveLength(0)
  })
})
