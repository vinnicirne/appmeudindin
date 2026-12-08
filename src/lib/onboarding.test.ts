import { describe, expect, it } from 'vitest'
import {
  buildOnboardingPlan,
  chooseOnboardingCategory,
  existingOnboardingItemKeys,
  parseMoneyInput,
  shouldRedirectToOnboarding,
  validateOnboardingInput,
} from './onboarding'

const validInput = {
  submissionId: 'abc12345-6789',
  income: { amount: '5.000,00', day: '5' },
  fixedBills: [
    { name: 'Aluguel', amount: 1500, day: 10 },
    { name: '', amount: '', day: '' },
  ],
  debts: [{ name: 'Cartão', amount: '800,50', day: 31, remainingInstallments: 3 }],
  goal: { title: 'Reserva', targetAmount: 10000, currentAmount: 500 },
}

describe('parseMoneyInput', () => {
  it('aceita pt-BR, número e decimal simples', () => {
    expect(parseMoneyInput('R$ 1.234,56')).toBe(1234.56)
    expect(parseMoneyInput('1.500')).toBe(1500)
    expect(parseMoneyInput(500.5)).toBe(500.5)
    expect(parseMoneyInput('500.50')).toBe(500.5)
  })

  it('rejeita texto inválido', () => {
    expect(parseMoneyInput('abc')).toBeNull()
    expect(parseMoneyInput('-10')).toBeNull()
    expect(parseMoneyInput('')).toBeNull()
  })
})

describe('validateOnboardingInput', () => {
  it('normaliza e ignora linhas em branco', () => {
    const result = validateOnboardingInput(validInput)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.income).toEqual({ amount: 5000, day: 5 })
    expect(result.value.fixedBills).toHaveLength(1)
    expect(result.value.debts[0].remainingInstallments).toBe(3)
    expect(result.value.goal?.currentAmount).toBe(500)
  })

  it('rejeita dia inválido, item parcial e envio vazio', () => {
    expect(validateOnboardingInput({ ...validInput, income: { amount: 1000, day: 32 } }).ok).toBe(false)
    expect(validateOnboardingInput({ ...validInput, fixedBills: [{ name: 'Luz', amount: '', day: 10 }] }).ok).toBe(false)
    expect(validateOnboardingInput({ submissionId: 'abc12345' }).ok).toBe(false)
    expect(validateOnboardingInput({ ...validInput, submissionId: 'x' }).ok).toBe(false)
  })

  it('rejeita parcelas fora do limite e meta já guardada maior que o alvo', () => {
    expect(validateOnboardingInput({
      ...validInput,
      debts: [{ name: 'Cartão', amount: 100, day: 10, remainingInstallments: 99 }],
    }).ok).toBe(false)
    expect(validateOnboardingInput({
      ...validInput,
      goal: { title: 'Reserva', targetAmount: 100, currentAmount: 200 },
    }).ok).toBe(false)
  })
})

describe('buildOnboardingPlan', () => {
  it('expande recorrências e parcelas com datas limitadas ao mês e marcador anti-duplicação', () => {
    const validation = validateOnboardingInput(validInput)
    if (!validation.ok) throw new Error(validation.error)
    const plan = buildOnboardingPlan(validation.value, '2026-01-15')

    const income = plan.transactions.filter(tx => tx.itemKey === 'income')
    const debt = plan.transactions.filter(tx => tx.itemKey === 'debt-0')
    expect(income).toHaveLength(12)
    expect(income[0]).toMatchObject({ date: '2026-01-05', type: 'INCOME', isRecurring: true, isPaid: false })
    expect(debt.map(tx => tx.date)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31'])
    expect(debt.map(tx => tx.description)).toEqual(['Cartão (1/3)', 'Cartão (2/3)', 'Cartão (3/3)'])
    expect(debt[0].notes).toContain('[onboarding:abc12345-6789:debt-0]')
    expect(plan.totals).toEqual({ income: 5000, fixedBills: 1500, debtsMonthly: 800.5, estimatedLeftover: 2699.5 })
  })

  it('dívida sem parcelas restantes vira despesa recorrente', () => {
    const validation = validateOnboardingInput({
      submissionId: 'abc12345',
      debts: [{ name: 'Fatura do cartão', amount: 900, day: 15 }],
    })
    if (!validation.ok) throw new Error(validation.error)
    const plan = buildOnboardingPlan(validation.value, '2026-01-15')
    expect(plan.transactions).toHaveLength(12)
    expect(plan.transactions[0]).toMatchObject({ isRecurring: true, installments: null })
  })
})

describe('existingOnboardingItemKeys', () => {
  it('identifica itens já criados do mesmo envio', () => {
    const keys = existingOnboardingItemKeys(
      ['Criado no onboarding [onboarding:abc12345:income]', 'outra nota', null],
      'abc12345',
    )
    expect([...keys]).toEqual(['income'])
  })
})

describe('chooseOnboardingCategory', () => {
  const categories = [
    { id: 'outros', label: 'Outros', user_id: null },
    { id: 'salario', label: 'Salário Mensal', user_id: null },
    { id: 'moradia', label: 'Moradia', user_id: null },
    { id: 'arquivada', label: 'Cartão', user_id: null, is_active: false },
  ]

  it('escolhe categorias existentes por tipo e nome', () => {
    expect(chooseOnboardingCategory(categories, 'income', 'Renda mensal')).toBe('salario')
    expect(chooseOnboardingCategory(categories, 'fixed', 'Aluguel')).toBe('moradia')
    expect(chooseOnboardingCategory(categories, 'debt', 'Cartão')).toBe('outros')
    expect(chooseOnboardingCategory([], 'fixed', 'Luz')).toBeNull()
  })
})

describe('shouldRedirectToOnboarding', () => {
  const base = {
    pathname: '/app',
    isAdmin: false,
    hasActivePlan: true,
    hasTransactions: false,
    cookieUserId: null,
    userId: 'user-1',
  }

  it('redireciona apenas usuário ativo sem dados entrando em /app', () => {
    expect(shouldRedirectToOnboarding(base)).toBe(true)
    expect(shouldRedirectToOnboarding({ ...base, pathname: '/onboarding' })).toBe(false)
    expect(shouldRedirectToOnboarding({ ...base, pathname: '/transactions' })).toBe(false)
    expect(shouldRedirectToOnboarding({ ...base, isAdmin: true })).toBe(false)
    expect(shouldRedirectToOnboarding({ ...base, hasActivePlan: false })).toBe(false)
    expect(shouldRedirectToOnboarding({ ...base, hasTransactions: true })).toBe(false)
    expect(shouldRedirectToOnboarding({ ...base, hasTransactions: null })).toBe(false)
    expect(shouldRedirectToOnboarding({ ...base, cookieUserId: 'user-1' })).toBe(false)
    expect(shouldRedirectToOnboarding({ ...base, cookieUserId: 'outro-usuario' })).toBe(true)
  })
})
