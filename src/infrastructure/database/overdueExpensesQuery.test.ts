import { createClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { getSaoPauloDateKey, overdueExpensesQuery } from './overdueExpensesQuery'

describe('contas vencidas', () => {
  it('vira o dia à meia-noite de São Paulo', () => {
    expect(getSaoPauloDateKey(new Date('2026-12-05T02:59:59Z'))).toBe('2026-12-04')
    expect(getSaoPauloDateKey(new Date('2026-12-05T03:00:00Z'))).toBe('2026-12-05')
  })

  it('busca somente despesas anteriores a hoje, incluindo os lançamentos sem status', async () => {
    const fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input))
      expect(url.pathname).toBe('/rest/v1/transactions')
      expect(url.searchParams.get('type')).toBe('eq.EXPENSE')
      expect(url.searchParams.get('or')).toBe('(is_paid.is.null,is_paid.eq.false)')
      expect(url.searchParams.getAll('date')).toEqual(['lt.2026-12-05T00:00:00Z'])
      return Response.json([])
    })
    const supabase = createClient('https://supabase.example.test', 'chave-de-teste', {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch },
    })

    const result = await overdueExpensesQuery(supabase, '2026-12-05', 'id')

    expect(result.error).toBeNull()
    expect(fetch).toHaveBeenCalledOnce()
  })
})
