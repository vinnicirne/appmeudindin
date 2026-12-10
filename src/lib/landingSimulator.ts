/**
 * Simulador rápido da landing.
 *
 * Cálculo puramente local e aritmético: nenhum valor é enviado, armazenado
 * ou associado ao visitante. O resultado é uma estimativa a partir dos
 * números digitados — não é promessa financeira nem recomendação.
 */

export interface LandingSimulatorInput {
  /** Renda/salário do mês. */
  income: number
  /** Contas fixas e vencimentos que ainda vão vencer. */
  fixedBills: number
  /** Gastos variáveis já feitos no mês. */
  variableSpent: number
  /** Dias restantes até o fim do mês (0 = último dia). */
  daysRemaining: number
  /** Valor que a pessoa quer separar para meta/reserva neste mês. */
  reserveGoal: number
}

export type LandingSimulatorStatus =
  | 'invalido'
  | 'sem-renda'
  | 'estourado'
  | 'apertado'
  | 'atencao'
  | 'folga'

export interface LandingSimulatorResult {
  status: LandingSimulatorStatus
  /** Contas fixas/vencimentos + gastos variáveis já feitos. */
  committedAmount: number
  /** Percentual da renda comprometido com contas e gastos; null sem renda. */
  committedPercent: number | null
  /** Percentual da renda em contas fixas/vencimentos; null sem renda. */
  fixedBillsPercent: number | null
  /** Renda − contas − gastos variáveis − reserva desejada. Pode ser negativo. */
  freeBalance: number
  /** Quanto falta quando o saldo livre fica negativo. */
  shortfall: number
  /** Saldo livre dividido pelos dias restantes (nunca negativo). */
  dailyAllowance: number
  /** Divisor usado no cálculo diário: dias restantes, ou 1 no último dia. */
  dailyDivisor: number
  /** Alerta textual sobre os vencimentos informados. */
  dueBillsAlert: string
}

const MAX_MONEY_VALUE = 10_000_000
export const MAX_DAYS_REMAINING = 31

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function isValidMoney(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= MAX_MONEY_VALUE
}

function isValidInput(input: LandingSimulatorInput): boolean {
  return (
    isValidMoney(input.income) &&
    isValidMoney(input.fixedBills) &&
    isValidMoney(input.variableSpent) &&
    isValidMoney(input.reserveGoal) &&
    Number.isInteger(input.daysRemaining) &&
    input.daysRemaining >= 0 &&
    input.daysRemaining <= MAX_DAYS_REMAINING
  )
}

/**
 * Converte o texto digitado (aceita "3.500,50", "3500,50", "3500.50" e
 * "R$ 3.500") em número. Retorna null para vazio, negativo ou inválido.
 */
export function parseMoneyInput(raw: string): number | null {
  const cleaned = raw.replace(/R\$/gi, '').replace(/\s/g, '')
  if (!cleaned) return null

  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : /^\d{1,3}(\.\d{3})+$/.test(cleaned)
      ? cleaned.replace(/\./g, '')
      : cleaned

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null

  const value = Number(normalized)
  return isValidMoney(value) ? roundCents(value) : null
}

/** Dias restantes: inteiro de 0 a 31. Retorna null para qualquer outro valor. */
export function parseDaysInput(raw: string): number | null {
  const cleaned = raw.trim()
  if (!/^\d+$/.test(cleaned)) return null
  const value = Number(cleaned)
  return value <= MAX_DAYS_REMAINING ? value : null
}

export function calculateLandingSimulator(
  input: LandingSimulatorInput,
): LandingSimulatorResult {
  if (!isValidInput(input)) {
    return {
      status: 'invalido',
      committedAmount: 0,
      committedPercent: null,
      fixedBillsPercent: null,
      freeBalance: 0,
      shortfall: 0,
      dailyAllowance: 0,
      dailyDivisor: 1,
      dueBillsAlert: 'Confira os valores digitados para ver o resultado.',
    }
  }

  const committedAmount = roundCents(input.fixedBills + input.variableSpent)
  const freeBalance = roundCents(
    input.income - input.fixedBills - input.variableSpent - input.reserveGoal,
  )
  const shortfall = freeBalance < 0 ? roundCents(-freeBalance) : 0
  const dailyDivisor = input.daysRemaining > 0 ? input.daysRemaining : 1
  const dailyAllowance =
    freeBalance > 0 ? roundCents(freeBalance / dailyDivisor) : 0
  const committedPercent =
    input.income > 0
      ? roundCents((committedAmount / input.income) * 100)
      : null
  const fixedBillsPercent =
    input.income > 0
      ? roundCents((input.fixedBills / input.income) * 100)
      : null

  let status: LandingSimulatorStatus
  if (input.income === 0) status = 'sem-renda'
  else if (freeBalance < 0) status = 'estourado'
  else if ((committedPercent ?? 0) >= 85) status = 'apertado'
  else if ((committedPercent ?? 0) >= 70) status = 'atencao'
  else status = 'folga'

  let dueBillsAlert: string
  if (input.fixedBills === 0) {
    dueBillsAlert =
      'Nenhum vencimento informado. Se ainda há contas para vencer, inclua o valor para o saldo livre não ficar otimista demais.'
  } else if (input.income === 0) {
    dueBillsAlert =
      'Há vencimentos informados, mas nenhuma renda. Sem renda no cálculo, não dá para estimar se as contas cabem no mês.'
  } else if (freeBalance < 0) {
    dueBillsAlert =
      'Atenção aos vencimentos: contas, gastos já feitos e reserva desejada passam da renda informada. Reveja datas e valores antes de assumir novos gastos.'
  } else if ((fixedBillsPercent ?? 0) >= 50) {
    dueBillsAlert =
      'Suas contas fixas e vencimentos consomem metade ou mais da renda. Acompanhe cada vencimento para não ser pego de surpresa.'
  } else {
    dueBillsAlert =
      'Pelos valores informados, os vencimentos cabem na renda do mês. Continue acompanhando as datas para manter essa folga.'
  }

  return {
    status,
    committedAmount,
    committedPercent,
    fixedBillsPercent,
    freeBalance,
    shortfall,
    dailyAllowance,
    dailyDivisor,
    dueBillsAlert,
  }
}
