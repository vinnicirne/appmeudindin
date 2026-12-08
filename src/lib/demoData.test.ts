import { describe, expect, it } from 'vitest'
import { demoCategories, demoPending, demoSummary } from './demoData'

describe('dados da demo', () => {
  it('usa valores fictícios consistentes', () => {
    expect(demoSummary.income).toBeGreaterThan(demoSummary.expenses)
    expect(demoPending.length).toBeGreaterThan(0)
    expect(demoCategories.reduce((sum, item) => sum + item.percent, 0)).toBe(100)
  })
})
