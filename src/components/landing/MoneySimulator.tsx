'use client'

import { useMemo, useState } from 'react'
import {
  calculateLandingSimulator,
  parseDaysInput,
  parseMoneyInput,
} from '@/lib/landingSimulator'
import { CheckoutCta, DemoCta } from './LandingCtas'

type FieldKey = 'income' | 'fixedBills' | 'variableSpent' | 'daysRemaining' | 'reserveGoal'

const fields: {
  key: FieldKey
  label: string
  hint: string
  prefix?: string
  inputMode: 'decimal' | 'numeric'
}[] = [
  {
    key: 'income',
    label: 'Sua renda/salário do mês',
    hint: 'Quanto entra no mês.',
    prefix: 'R$',
    inputMode: 'decimal',
  },
  {
    key: 'fixedBills',
    label: 'Contas fixas e vencimentos que ainda vão vencer',
    hint: 'Aluguel, contas, parcelas e compromissos já assumidos.',
    prefix: 'R$',
    inputMode: 'decimal',
  },
  {
    key: 'variableSpent',
    label: 'Gastos variáveis que você já fez',
    hint: 'Mercado, transporte, lazer e outros gastos do mês até agora.',
    prefix: 'R$',
    inputMode: 'decimal',
  },
  {
    key: 'daysRemaining',
    label: 'Dias restantes até o fim do mês',
    hint: 'Use 0 se hoje é o último dia.',
    inputMode: 'numeric',
  },
  {
    key: 'reserveGoal',
    label: 'Quanto quer separar para meta/reserva',
    hint: 'Valor que você quer guardar neste mês, se couber.',
    prefix: 'R$',
    inputMode: 'decimal',
  },
]

const statusCopy = {
  folga: {
    title: 'Pelos seus números, há folga para planejar',
    className: 'bg-emerald-100 text-emerald-950',
  },
  atencao: {
    title: 'Atenção: boa parte da renda já está comprometida',
    className: 'bg-amber-100 text-amber-950',
  },
  apertado: {
    title: 'Mês apertado: quase toda a renda já tem destino',
    className: 'bg-orange-100 text-orange-950',
  },
  estourado: {
    title: 'Pelos seus números, o mês não fecha',
    className: 'bg-rose-100 text-rose-950',
  },
  'sem-renda': {
    title: 'Informe sua renda para ver o diagnóstico',
    className: 'bg-slate-200 text-slate-950',
  },
  invalido: {
    title: 'Confira os campos destacados',
    className: 'bg-slate-200 text-slate-950',
  },
} as const

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatPercent(value: number | null) {
  if (value === null) return '—'
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}

/**
 * Simulador central da landing. Os valores vivem só no estado desta
 * página: nada é enviado, armazenado ou incluído em eventos do pixel.
 */
export function MoneySimulator({ checkoutUrl }: { checkoutUrl: string | null }) {
  const [values, setValues] = useState<Record<FieldKey, string>>({
    income: '3500',
    fixedBills: '1450',
    variableSpent: '620',
    daysRemaining: '12',
    reserveGoal: '300',
  })
  const [touched, setTouched] = useState(false)

  const parsed = useMemo(
    () => ({
      income: parseMoneyInput(values.income),
      fixedBills: parseMoneyInput(values.fixedBills),
      variableSpent: parseMoneyInput(values.variableSpent),
      daysRemaining: parseDaysInput(values.daysRemaining),
      reserveGoal: parseMoneyInput(values.reserveGoal),
    }),
    [values],
  )

  const hasInvalidField = Object.values(parsed).some((value) => value === null)

  const result = useMemo(() => {
    if (hasInvalidField) return null
    return calculateLandingSimulator({
      income: parsed.income ?? 0,
      fixedBills: parsed.fixedBills ?? 0,
      variableSpent: parsed.variableSpent ?? 0,
      daysRemaining: parsed.daysRemaining ?? 0,
      reserveGoal: parsed.reserveGoal ?? 0,
    })
  }, [hasInvalidField, parsed])

  const status = result ? statusCopy[result.status] : statusCopy.invalido

  return (
    <div className="overflow-hidden rounded-[2rem] border border-emerald-900/10 bg-white shadow-2xl shadow-emerald-900/15">
      <div className="grid lg:grid-cols-[1.05fr_.95fr]">
        <div className="p-6 sm:p-8">
          <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
            Simulador rápido · sem cadastro
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
            Quanto você pode gastar hoje sem comprometer o resto do mês?
          </h2>
          <p className="mt-3 leading-7 text-slate-700">
            {touched
              ? 'Ajuste os valores e veja o resultado na hora.'
              : 'Começamos com um exemplo editável. Troque pelos seus valores e veja o resultado na hora.'}{' '}
            Os números ficam só nesta página: nada é enviado ou armazenado.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {fields.map((field) => {
              const invalid = parsed[field.key] === null
              const inputId = `simulador-${field.key}`
              return (
                <div key={field.key} className={field.key === 'income' ? 'sm:col-span-2' : undefined}>
                  <label htmlFor={inputId} className="block text-sm font-extrabold text-slate-950">
                    {field.label}
                  </label>
                  <div
                    className={`mt-1.5 flex items-center rounded-2xl border-2 bg-white px-4 focus-within:ring-2 focus-within:ring-emerald-700 focus-within:ring-offset-1 ${
                      invalid ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  >
                    {field.prefix && (
                      <span className="pr-2 font-bold text-slate-500" aria-hidden="true">
                        {field.prefix}
                      </span>
                    )}
                    <input
                      id={inputId}
                      value={values[field.key]}
                      inputMode={field.inputMode}
                      autoComplete="off"
                      aria-invalid={invalid}
                      aria-describedby={`${inputId}-hint`}
                      onChange={(event) => {
                        setTouched(true)
                        setValues((current) => ({ ...current, [field.key]: event.target.value }))
                      }}
                      className="w-full bg-transparent py-3 text-lg font-extrabold text-slate-950 outline-none"
                    />
                  </div>
                  <p id={`${inputId}-hint`} className={`mt-1 text-xs font-medium ${invalid ? 'text-rose-700' : 'text-slate-600'}`}>
                    {invalid
                      ? field.key === 'daysRemaining'
                        ? 'Informe um número inteiro de 0 a 31.'
                        : 'Informe um valor válido, sem sinal negativo.'
                      : field.hint}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col bg-emerald-950 p-6 text-white sm:p-8" aria-live="polite">
          <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-extrabold ${status.className}`}>
            {status.title}
          </span>

          {result ? (
            <>
              <p className="mt-6 text-sm font-bold text-emerald-200">
                Você pode gastar hoje até, aproximadamente
              </p>
              <p className="mt-1 text-5xl font-black tracking-tight sm:text-6xl">
                {formatCurrency(result.dailyAllowance)}
              </p>
              <p className="mt-2 text-sm leading-6 text-emerald-100/90">
                {result.freeBalance > 0
                  ? result.dailyDivisor === 1 && parsed.daysRemaining === 0
                    ? 'Hoje é o último dia do cálculo: esse é todo o saldo livre estimado.'
                    : `Saldo livre estimado dividido pelos ${result.dailyDivisor} dias restantes.`
                  : result.shortfall > 0
                    ? `Faltam ${formatCurrency(result.shortfall)} para contas, gastos e reserva caberem na renda informada.`
                    : 'Não sobra saldo livre pelos valores informados.'}
              </p>

              <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-white/10 p-4">
                  <dt className="font-bold text-emerald-200">Saldo livre estimado</dt>
                  <dd className="mt-1 text-xl font-black">{formatCurrency(result.freeBalance)}</dd>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <dt className="font-bold text-emerald-200">Renda comprometida</dt>
                  <dd className="mt-1 text-xl font-black">{formatPercent(result.committedPercent)}</dd>
                  <dd className="mt-0.5 text-xs text-emerald-100/80">
                    {formatCurrency(result.committedAmount)} em contas e gastos
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-2xl border border-amber-300/40 bg-amber-400/10 p-4">
                <p className="flex items-start gap-2 text-sm leading-6 text-amber-50">
                  <span aria-hidden="true" className="material-symbols-outlined mt-0.5 text-lg">event_upcoming</span>
                  <span>
                    <strong className="block">Alerta de vencimentos</strong>
                    {result.dueBillsAlert}
                  </span>
                </p>
              </div>
            </>
          ) : (
            <p className="mt-6 leading-7 text-emerald-50">
              Corrija os campos destacados para ver quanto pode gastar hoje, seu saldo livre
              estimado e o alerta de vencimentos.
            </p>
          )}

          <p className="mt-4 text-xs leading-5 text-emerald-100/80">
            Estimativa aritmética a partir dos valores digitados. Não é promessa de resultado,
            recomendação financeira nem previsão: contas esquecidas ou gastos novos mudam o número.
          </p>

          <div className="mt-auto flex flex-col gap-3 pt-6">
            <CheckoutCta
              checkoutUrl={checkoutUrl}
              label="Quero acompanhar isso no Meu Din Din"
              className="inline-flex items-center justify-center rounded-2xl bg-white px-6 py-4 text-center font-extrabold text-emerald-950 shadow-lg transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-emerald-950"
            />
            <DemoCta
              label="Prefiro ver a demo primeiro"
              className="inline-flex items-center justify-center rounded-2xl border-2 border-emerald-300/60 px-6 py-4 text-center font-extrabold text-white transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-emerald-950"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
