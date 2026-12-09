import { buildFinancialDiagnosis, type DiagnosisTransaction } from './financialDiagnosis'

export const demoSummary = {
  income: 4200,
  expenses: 2865.4,
  pendingIncome: 650,
  pendingExpenses: 918.9,
}

export const demoPending = [
  { id: 'aluguel', label: 'Aluguel', category: 'Moradia', due: 'Vence amanhã', amount: 650, type: 'expense' },
  { id: 'internet', label: 'Internet', category: 'Casa', due: 'Vence em 3 dias', amount: 119.9, type: 'expense' },
  { id: 'mercado', label: 'Mercado planejado', category: 'Alimentação', due: 'Pendente', amount: 149, type: 'expense' },
  { id: 'extra', label: 'Trabalho extra', category: 'Receita', due: 'A receber', amount: 650, type: 'income' },
] as const

export const demoCategories = [
  { name: 'Moradia', amount: 980, percent: 34 },
  { name: 'Alimentação', amount: 642.3, percent: 22 },
  { name: 'Transporte', amount: 388.1, percent: 14 },
  { name: 'Lazer', amount: 286, percent: 10 },
  { name: 'Outros', amount: 569, percent: 20 },
] as const

export const demoGoals = [
  { name: 'Reserva de emergência', current: 840, target: 3000 },
  { name: 'Caixinha da viagem', current: 425, target: 1500 },
] as const

/**
 * Diagnóstico da demo calculado pelo mesmo motor da área logada,
 * a partir dos valores fictícios acima. As pendências fictícias vencem
 * na data de referência para o exemplo não nascer com contas vencidas.
 */
export function buildDemoDiagnosis(referenceDate?: string) {
  const reference = referenceDate ?? new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
  }).format(new Date())
  const monthStart = `${reference.slice(0, 7)}-01`
  const pendingByCategory: Record<string, number> = {
    Moradia: 650,
    Alimentação: 149,
    Outros: 119.9,
  }

  const transactions: DiagnosisTransaction[] = [
    {
      id: 'demo-salario',
      date: monthStart,
      description: 'Salário fictício',
      category_id: 'Receita',
      type: 'INCOME',
      amount: demoSummary.income - demoSummary.pendingIncome,
      is_paid: true,
    },
    {
      id: 'demo-extra',
      date: reference,
      description: 'Trabalho extra fictício',
      category_id: 'Receita',
      type: 'INCOME',
      amount: demoSummary.pendingIncome,
      is_paid: false,
    },
    ...demoCategories.flatMap((category) => {
      const pending = pendingByCategory[category.name] ?? 0
      const paid = Math.round((category.amount - pending) * 100) / 100
      return [
        ...(paid > 0
          ? [{
              id: `demo-${category.name}-pago`,
              date: monthStart,
              description: `${category.name} fictício`,
              category_id: category.name,
              type: 'EXPENSE' as const,
              amount: paid,
              is_paid: true,
            }]
          : []),
        ...(pending > 0
          ? [{
              id: `demo-${category.name}-pendente`,
              date: reference,
              description: `${category.name} fictício pendente`,
              category_id: category.name,
              type: 'EXPENSE' as const,
              amount: pending,
              is_paid: false,
            }]
          : []),
      ]
    }),
  ]

  return buildFinancialDiagnosis({
    transactions,
    goals: demoGoals.map((goal) => ({
      title: goal.name,
      target_amount: goal.target,
      current_amount: goal.current,
    })),
    vaults: [{ name: 'Reserva de emergência', balance: demoGoals[0].current }],
    referenceDate: reference,
  })
}

export function formatDemoCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
