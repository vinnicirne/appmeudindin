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

export function formatDemoCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
