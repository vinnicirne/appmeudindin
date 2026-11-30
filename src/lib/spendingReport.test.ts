import { describe, expect, it } from 'vitest'
import {
  buildReportCsv, categorizeReportRows, currentReportPeriod, isValidReportPeriod, summarizeReport,
  type ReportFilters, type ReportTransaction,
} from './spendingReport'

const period = { start: '2024-02-01', end: '2024-02-04' }
const filters: ReportFilters = { type: 'ALL', status: 'ALL', category: '', search: '' }

describe('relatório de gastos', () => {
  it('valida períodos abertos, datas reais e a ordem dos limites', () => {
    expect(currentReportPeriod('2024-02-01').end).toBe('2024-02-29')
    expect(isValidReportPeriod({ start: '', end: '' })).toBe(true)
    expect(isValidReportPeriod({ start: '2023-02-29', end: '' })).toBe(false)
    expect(isValidReportPeriod({ start: period.end, end: period.start })).toBe(false)
  })

  const source: ReportTransaction[] = [
    { id: '1', date: '2024-02-03T23:59:59+00:00', description: 'Pão', category_id: 'food', type: 'EXPENSE', amount: '0.10', is_paid: true },
    { id: '2', date: '2024-02-03T12:00:00+00:00', description: '  =A1', category_id: 'alimentacao', type: 'EXPENSE', amount: '0.20', is_paid: null },
    { id: '3', date: '2024-02-01T12:00:00+00:00', description: 'Salário', category_id: null, type: 'INCOME', amount: 100, is_paid: true },
    { id: '4', date: '2024-02-01T12:00:00+00:00', description: 'Ônibus', category_id: 'transporte', type: 'EXPENSE', amount: 10, is_paid: true },
  ]
  const rows = categorizeReportRows(source, [{ id: 'food', slug: 'alimentacao', label: 'Alimentação; "Casa"' }])

  it('soma em centavos, mantém dias sem lançamentos e agrupa ID e slug na mesma categoria', () => {
    const report = summarizeReport(rows, filters, period)
    expect(report).toMatchObject({
      income: 100, expense: 10.30, balance: 89.70, receivedIncome: 100, pendingIncome: 0,
      paidExpense: 10.10, pendingExpense: 0.20, settledBalance: 89.90,
    })
    expect(report.rankedExpenses).toHaveLength(2)
    expect(report.rankedExpenses[1]).toMatchObject({ id: 'food', amount: 0.30 })
    expect(report.trend.map(day => day.expense)).toEqual([10, 0, 0.30, 0])
  })

  it('aplica filtros ao resumo, à evolução e às mesmas linhas exportadas', () => {
    const paid = summarizeReport(rows, { ...filters, status: 'PAID', category: 'food', search: 'pao' }, period)
    expect(paid).toMatchObject({ expense: 0.10, pendingExpense: 0 })
    expect(paid.results.map(row => row.id)).toEqual(['1'])

    const pending = summarizeReport(rows, { ...filters, status: 'PENDING', type: 'EXPENSE' }, period)
    expect(pending.results.map(row => row.id)).toEqual(['2'])
    expect(buildReportCsv(pending.results)).toContain(`03/02/2024;"'  =A1";"Alimentação; ""Casa""";Despesa;0,20;A pagar`)
  })

  it('ordena as fontes de receita e distingue os quatro estados financeiros', () => {
    const incomeRows = categorizeReportRows([
      { id: '5', date: '2024-02-02', description: 'Repasse', category_id: 'servicos', type: 'INCOME', amount: 200, is_paid: false },
      { id: '6', date: '2024-02-01', description: 'Serviço', category_id: 'servicos', type: 'INCOME', amount: 50, is_paid: true },
    ], [{ id: 'servicos', label: 'Serviços' }])
    const report = summarizeReport([rows[0], rows[1], incomeRows[0], incomeRows[1], rows[2], rows[3]], filters, period)
    expect(report).toMatchObject({
      receivedIncome: 150, pendingIncome: 200, paidExpense: 10.10, pendingExpense: 0.20,
      settledBalance: 139.90, balance: 339.70,
    })
    expect(report.rankedIncome.map(({ label, amount }) => [label, amount])).toEqual([
      ['Serviços', 250], ['Sem categoria', 100],
    ])
    const csv = buildReportCsv(report.results)
    expect(csv).toContain('200,00;A receber')
    expect(csv).toContain('50,00;Recebido')
    expect(csv).toContain('10,00;Pago')
    expect(csv).toContain('0,20;A pagar')
  })

  it('deixa gráficos e registros vazios quando nenhum lançamento corresponde', () => {
    expect(summarizeReport(rows, { ...filters, search: 'sem resultado' }, period)).toMatchObject({
      results: [], rankedExpenses: [], rankedIncome: [], trend: [], income: 0, expense: 0, balance: 0,
    })
  })
})
