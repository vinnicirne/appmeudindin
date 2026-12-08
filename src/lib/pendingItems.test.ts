import { describe, expect, it } from 'vitest'
import { getSaoPauloPendingDateKey, groupPendingItems, type PendingItem } from './pendingItems'

const item = (partial: Partial<PendingItem>): PendingItem => ({
  id: partial.id ?? '1',
  date: partial.date ?? '2026-12-08',
  description: partial.description ?? 'Conta',
  categoryLabel: partial.categoryLabel ?? 'Moradia',
  type: partial.type ?? 'EXPENSE',
  amount: partial.amount ?? 100,
})

describe('central de pendências', () => {
  it('agrupa atrasadas, hoje, semana, próximas e exclui fora de 30 dias', () => {
    const summary = groupPendingItems([
      item({ id: 'fora', date: '2027-01-08' }),
      item({ id: 'proxima', date: '2027-01-07', amount: 40 }),
      item({ id: 'semana', date: '2026-12-15', amount: 30 }),
      item({ id: 'hoje', date: '2026-12-08', amount: 20 }),
      item({ id: 'atrasada', date: '2026-12-07', amount: 10 }),
    ], '2026-12-08')

    expect(summary.groups.map(group => [group.key, group.items.map(entry => entry.id), group.total])).toEqual([
      ['overdue', ['atrasada'], 10],
      ['today', ['hoje'], 20],
      ['week', ['semana'], 30],
      ['upcoming', ['proxima'], 40],
    ])
    expect(summary.total).toBe(100)
    expect(summary.count).toBe(4)
  })

  it('separa a pagar e a receber nos grupos e no total geral', () => {
    const summary = groupPendingItems([
      item({ id: 'pagar', date: '2026-12-08', type: 'EXPENSE', amount: 70.1 }),
      item({ id: 'receber', date: '2026-12-08', type: 'INCOME', amount: 120.2 }),
      item({ id: 'receber-atrasado', date: '2026-12-01', type: 'INCOME', amount: 9.9 }),
    ], '2026-12-08')

    expect(summary.groups[0]).toMatchObject({ payableTotal: 0, receivableTotal: 9.9, total: 9.9 })
    expect(summary.groups[1]).toMatchObject({ payableTotal: 70.1, receivableTotal: 120.2, total: 190.3 })
    expect(summary).toMatchObject({ payableTotal: 70.1, receivableTotal: 130.1, total: 200.2 })
  })

  it('ordena por vencimento e atravessa a virada do mês', () => {
    const summary = groupPendingItems([
      item({ id: 'jan-05', date: '2027-01-05' }),
      item({ id: 'dez-31', date: '2026-12-31' }),
      item({ id: 'jan-02', date: '2027-01-02' }),
    ], '2026-12-30')

    expect(summary.groups[2].items.map(entry => entry.id)).toEqual(['dez-31', 'jan-02', 'jan-05'])
  })

  it('usa o dia de America/Sao_Paulo na virada UTC', () => {
    expect(getSaoPauloPendingDateKey(new Date('2026-12-08T02:59:59Z'))).toBe('2026-12-07')
    expect(getSaoPauloPendingDateKey(new Date('2026-12-08T03:00:00Z'))).toBe('2026-12-08')

    const summary = groupPendingItems([
      item({ id: 'ontem-sp', date: '2026-12-07T00:00:00Z' }),
      item({ id: 'hoje-sp', date: '2026-12-08T00:00:00Z' }),
    ], new Date('2026-12-08T02:59:59Z'))

    expect(summary.referenceDate).toBe('2026-12-07')
    expect(summary.groups[1].items.map(entry => entry.id)).toEqual(['ontem-sp'])
    expect(summary.groups[2].items.map(entry => entry.id)).toEqual(['hoje-sp'])
  })
})
