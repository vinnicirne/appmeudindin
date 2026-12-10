import { describe, expect, it } from 'vitest'
import {
  calculateLandingSimulator,
  parseDaysInput,
  parseMoneyInput,
} from './landingSimulator'

describe('parseMoneyInput', () => {
  it('aceita formatos comuns em reais', () => {
    expect(parseMoneyInput('3500')).toBe(3500)
    expect(parseMoneyInput('3.500,50')).toBe(3500.5)
    expect(parseMoneyInput('3500,50')).toBe(3500.5)
    expect(parseMoneyInput('3500.50')).toBe(3500.5)
    expect(parseMoneyInput('R$ 3.500')).toBe(3500)
    expect(parseMoneyInput('0')).toBe(0)
    expect(parseMoneyInput('0,00')).toBe(0)
  })

  it('rejeita vazio, negativo, texto e valor absurdo', () => {
    expect(parseMoneyInput('')).toBeNull()
    expect(parseMoneyInput('   ')).toBeNull()
    expect(parseMoneyInput('-100')).toBeNull()
    expect(parseMoneyInput('abc')).toBeNull()
    expect(parseMoneyInput('1.234,567')).toBeNull()
    expect(parseMoneyInput('999999999')).toBeNull()
  })
})

describe('parseDaysInput', () => {
  it('aceita de 0 a 31 dias', () => {
    expect(parseDaysInput('0')).toBe(0)
    expect(parseDaysInput('12')).toBe(12)
    expect(parseDaysInput('31')).toBe(31)
  })

  it('rejeita negativo, decimal, vazio e acima de 31', () => {
    expect(parseDaysInput('-1')).toBeNull()
    expect(parseDaysInput('1,5')).toBeNull()
    expect(parseDaysInput('')).toBeNull()
    expect(parseDaysInput('32')).toBeNull()
    expect(parseDaysInput('abc')).toBeNull()
  })
})

describe('calculateLandingSimulator', () => {
  it('calcula saldo livre, gasto diário e renda comprometida', () => {
    const result = calculateLandingSimulator({
      income: 3500,
      fixedBills: 1450,
      variableSpent: 620,
      daysRemaining: 12,
      reserveGoal: 300,
    })

    expect(result.status).toBe('folga')
    expect(result.committedAmount).toBe(2070)
    expect(result.committedPercent).toBe(59.14)
    expect(result.freeBalance).toBe(1130)
    expect(result.dailyAllowance).toBe(94.17)
    expect(result.shortfall).toBe(0)
  })

  it('no último dia (0 dias restantes), o gasto de hoje é o saldo livre', () => {
    const result = calculateLandingSimulator({
      income: 2000,
      fixedBills: 800,
      variableSpent: 500,
      daysRemaining: 0,
      reserveGoal: 200,
    })

    expect(result.dailyDivisor).toBe(1)
    expect(result.freeBalance).toBe(500)
    expect(result.dailyAllowance).toBe(500)
  })

  it('marca estourado e zera o gasto diário quando falta dinheiro', () => {
    const result = calculateLandingSimulator({
      income: 2000,
      fixedBills: 1400,
      variableSpent: 700,
      daysRemaining: 10,
      reserveGoal: 300,
    })

    expect(result.status).toBe('estourado')
    expect(result.freeBalance).toBe(-400)
    expect(result.shortfall).toBe(400)
    expect(result.dailyAllowance).toBe(0)
    expect(result.committedPercent).toBe(105)
    expect(result.dueBillsAlert).toContain('Atenção aos vencimentos')
  })

  it('sem renda, não inventa percentual', () => {
    const result = calculateLandingSimulator({
      income: 0,
      fixedBills: 500,
      variableSpent: 0,
      daysRemaining: 15,
      reserveGoal: 0,
    })

    expect(result.status).toBe('sem-renda')
    expect(result.committedPercent).toBeNull()
    expect(result.fixedBillsPercent).toBeNull()
    expect(result.freeBalance).toBe(-500)
    expect(result.dailyAllowance).toBe(0)
  })

  it('tudo zerado não quebra e alerta sobre vencimentos não informados', () => {
    const result = calculateLandingSimulator({
      income: 0,
      fixedBills: 0,
      variableSpent: 0,
      daysRemaining: 0,
      reserveGoal: 0,
    })

    expect(result.status).toBe('sem-renda')
    expect(result.freeBalance).toBe(0)
    expect(result.dailyAllowance).toBe(0)
    expect(result.dueBillsAlert).toContain('Nenhum vencimento informado')
  })

  it('classifica atenção e apertado pela renda comprometida', () => {
    expect(
      calculateLandingSimulator({
        income: 1000,
        fixedBills: 500,
        variableSpent: 250,
        daysRemaining: 5,
        reserveGoal: 0,
      }).status,
    ).toBe('atencao')

    expect(
      calculateLandingSimulator({
        income: 1000,
        fixedBills: 600,
        variableSpent: 300,
        daysRemaining: 5,
        reserveGoal: 0,
      }).status,
    ).toBe('apertado')
  })

  it('alerta quando contas fixas consomem metade ou mais da renda', () => {
    const result = calculateLandingSimulator({
      income: 3000,
      fixedBills: 1600,
      variableSpent: 200,
      daysRemaining: 20,
      reserveGoal: 100,
    })

    expect(result.fixedBillsPercent).toBe(53.33)
    expect(result.dueBillsAlert).toContain('metade ou mais da renda')
  })

  it('rejeita valores inválidos sem produzir resultado enganoso', () => {
    const base = {
      income: 3000,
      fixedBills: 1000,
      variableSpent: 500,
      daysRemaining: 10,
      reserveGoal: 200,
    }

    for (const input of [
      { ...base, income: -1 },
      { ...base, fixedBills: Number.NaN },
      { ...base, variableSpent: Number.POSITIVE_INFINITY },
      { ...base, reserveGoal: -50 },
      { ...base, daysRemaining: -1 },
      { ...base, daysRemaining: 32 },
      { ...base, daysRemaining: 1.5 },
    ]) {
      const result = calculateLandingSimulator(input)
      expect(result.status).toBe('invalido')
      expect(result.dailyAllowance).toBe(0)
      expect(result.committedPercent).toBeNull()
    }
  })
})
