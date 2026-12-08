'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { completeOnboardingAction, skipOnboardingAction } from '@/app/actions/onboardingActions'
import { MAX_DEBTS, MAX_FIXED_BILLS, parseMoneyInput, validateOnboardingInput } from '@/lib/onboarding'

interface BillDraft {
  name: string
  amount: string
  day: string
}

interface DebtDraft extends BillDraft {
  remainingInstallments: string
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const inputClass = 'h-12 w-full rounded-xl border border-border bg-background px-3 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30'
const labelClass = 'grid gap-1.5 text-sm font-medium'
const primaryClass = 'inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50'
const secondaryClass = 'inline-flex h-12 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50'

const steps = ['Renda', 'Contas fixas', 'Cartão e dívidas', 'Meta', 'Revisão']

function newSubmissionId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `onboarding-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export default function OnboardingClient() {
  const router = useRouter()
  const [submissionId] = useState(newSubmissionId)
  const [step, setStep] = useState(0)
  const [incomeAmount, setIncomeAmount] = useState('')
  const [incomeDay, setIncomeDay] = useState('5')
  const [fixedBills, setFixedBills] = useState<BillDraft[]>([{ name: '', amount: '', day: '10' }])
  const [debts, setDebts] = useState<DebtDraft[]>([{ name: '', amount: '', day: '15', remainingInstallments: '' }])
  const [goalTitle, setGoalTitle] = useState('Reserva de emergência')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalCurrent, setGoalCurrent] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [skipping, setSkipping] = useState(false)

  const payload = useMemo(() => ({
    submissionId,
    income: { amount: incomeAmount, day: incomeDay },
    fixedBills,
    debts,
    goal: { title: goalTitle, targetAmount: goalTarget, currentAmount: goalCurrent },
  }), [submissionId, incomeAmount, incomeDay, fixedBills, debts, goalTitle, goalTarget, goalCurrent])

  const totals = useMemo(() => {
    const income = parseMoneyInput(incomeAmount) ?? 0
    const fixed = fixedBills.reduce((sum, bill) => sum + (parseMoneyInput(bill.amount) ?? 0), 0)
    const debt = debts.reduce((sum, item) => sum + (parseMoneyInput(item.amount) ?? 0), 0)
    return { income, fixed, debt, leftover: income - fixed - debt }
  }, [incomeAmount, fixedBills, debts])

  function validateStep(current: number): string {
    if (current === 0 && incomeAmount.trim()) {
      if ((parseMoneyInput(incomeAmount) ?? 0) <= 0) return 'Informe um valor de renda válido ou deixe em branco.'
      const day = Number(incomeDay)
      if (!Number.isInteger(day) || day < 1 || day > 31) return 'O dia da renda deve estar entre 1 e 31.'
    }
    const list = current === 1 ? fixedBills : current === 2 ? debts : []
    for (const item of list) {
      const blank = !item.name.trim() && !item.amount.trim()
      if (blank) continue
      if (!item.name.trim()) return 'Informe o nome de cada item preenchido.'
      if ((parseMoneyInput(item.amount) ?? 0) <= 0) return `Informe um valor válido para "${item.name.trim()}".`
      const day = Number(item.day)
      if (!Number.isInteger(day) || day < 1 || day > 31) return `O dia de "${item.name.trim()}" deve estar entre 1 e 31.`
      if (current === 2) {
        const remaining = (item as DebtDraft).remainingInstallments.trim()
        if (remaining && (!Number.isInteger(Number(remaining)) || Number(remaining) < 1 || Number(remaining) > 48)) {
          return `Parcelas restantes de "${item.name.trim()}" devem estar entre 1 e 48.`
        }
      }
    }
    if (current === 3 && goalTarget.trim()) {
      const target = parseMoneyInput(goalTarget) ?? 0
      const currentAmount = goalCurrent.trim() ? parseMoneyInput(goalCurrent) : 0
      if (target <= 0) return 'Informe um valor de meta válido ou deixe em branco.'
      if (currentAmount === null || currentAmount < 0 || currentAmount > target) {
        return 'O valor já guardado deve estar entre zero e o valor da meta.'
      }
    }
    return ''
  }

  function next() {
    const stepError = validateStep(step)
    setError(stepError)
    if (!stepError) setStep(current => Math.min(steps.length - 1, current + 1))
  }

  async function skip() {
    if (submitting || skipping) return
    setSkipping(true)
    setError('')
    const result = await skipOnboardingAction()
    if ('error' in result && result.error) {
      setError(result.error)
      setSkipping(false)
      return
    }
    router.push('/app')
    router.refresh()
  }

  async function complete() {
    if (submitting || skipping) return
    const validation = validateOnboardingInput(payload)
    if (!validation.ok) {
      setError(validation.error)
      return
    }
    setSubmitting(true)
    setError('')
    const result = await completeOnboardingAction(payload)
    if ('error' in result && result.error) {
      setError(result.error)
      setSubmitting(false)
      return
    }
    router.push('/saude-financeira')
    router.refresh()
  }

  const filledBills = fixedBills.filter(bill => bill.name.trim() || bill.amount.trim())
  const filledDebts = debts.filter(debt => debt.name.trim() || debt.amount.trim())

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8">
      <header>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Diagnóstico em 3 minutos</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Vamos montar sua base</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Informe só o essencial. Criamos os lançamentos recorrentes e você ajusta depois no extrato.
            </p>
          </div>
          <button type="button" onClick={skip} disabled={submitting || skipping} className="shrink-0 text-sm font-medium underline disabled:opacity-50">
            {skipping ? 'Pulando…' : 'Pular'}
          </button>
        </div>
        <ol className="mt-5 flex gap-1.5" aria-label={`Etapa ${step + 1} de ${steps.length}: ${steps[step]}`}>
          {steps.map((label, index) => (
            <li key={label} className={`h-2 flex-1 rounded-full ${index <= step ? 'bg-emerald-500' : 'bg-muted'}`} aria-hidden="true" />
          ))}
        </ol>
        <p className="mt-2 text-xs font-medium text-muted-foreground">Etapa {step + 1} de {steps.length} · {steps[step]}</p>
      </header>

      <section className="mt-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
        {step === 0 && (
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-bold">Quanto entra por mês?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Salário ou renda principal. Deixe em branco se não tiver renda fixa.</p>
            </div>
            <label className={labelClass}>
              Valor mensal (R$)
              <input className={inputClass} value={incomeAmount} onChange={event => setIncomeAmount(event.target.value)} inputMode="decimal" placeholder="Ex.: 3.500,00" autoComplete="off" />
            </label>
            <label className={labelClass}>
              Dia em que entra
              <input className={inputClass} value={incomeDay} onChange={event => setIncomeDay(event.target.value)} inputMode="numeric" pattern="[0-9]*" min="1" max="31" />
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-bold">Quais são suas contas fixas?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Aluguel, luz, internet, assinaturas. Pode deixar em branco.</p>
            </div>
            {fixedBills.map((bill, index) => (
              <fieldset key={index} className="grid gap-3 rounded-xl border border-border p-3">
                <legend className="px-1 text-xs font-semibold text-muted-foreground">Conta {index + 1}</legend>
                <label className={labelClass}>
                  Nome
                  <input className={inputClass} value={bill.name} onChange={event => setFixedBills(items => items.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} placeholder="Ex.: Aluguel" autoComplete="off" />
                </label>
                <div className="grid grid-cols-[1fr_110px] gap-3">
                  <label className={labelClass}>
                    Valor (R$)
                    <input className={inputClass} value={bill.amount} onChange={event => setFixedBills(items => items.map((item, i) => i === index ? { ...item, amount: event.target.value } : item))} inputMode="decimal" placeholder="0,00" autoComplete="off" />
                  </label>
                  <label className={labelClass}>
                    Vencimento
                    <input className={inputClass} value={bill.day} onChange={event => setFixedBills(items => items.map((item, i) => i === index ? { ...item, day: event.target.value } : item))} inputMode="numeric" pattern="[0-9]*" min="1" max="31" />
                  </label>
                </div>
                {fixedBills.length > 1 && (
                  <button type="button" className="justify-self-start text-sm font-medium text-destructive" onClick={() => setFixedBills(items => items.filter((_, i) => i !== index))}>
                    Remover conta
                  </button>
                )}
              </fieldset>
            ))}
            {fixedBills.length < MAX_FIXED_BILLS && (
              <button type="button" className={secondaryClass} onClick={() => setFixedBills(items => [...items, { name: '', amount: '', day: '10' }])}>
                Adicionar conta fixa
              </button>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-bold">Tem cartão, parcelas ou dívidas?</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Informe o valor mensal. Se souber quantas parcelas faltam, preencha; sem isso, tratamos como compromisso mensal.
              </p>
            </div>
            {debts.map((debt, index) => (
              <fieldset key={index} className="grid gap-3 rounded-xl border border-border p-3">
                <legend className="px-1 text-xs font-semibold text-muted-foreground">Compromisso {index + 1}</legend>
                <label className={labelClass}>
                  Nome
                  <input className={inputClass} value={debt.name} onChange={event => setDebts(items => items.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} placeholder="Ex.: Fatura do cartão" autoComplete="off" />
                </label>
                <div className="grid grid-cols-[1fr_110px] gap-3">
                  <label className={labelClass}>
                    Valor mensal (R$)
                    <input className={inputClass} value={debt.amount} onChange={event => setDebts(items => items.map((item, i) => i === index ? { ...item, amount: event.target.value } : item))} inputMode="decimal" placeholder="0,00" autoComplete="off" />
                  </label>
                  <label className={labelClass}>
                    Vencimento
                    <input className={inputClass} value={debt.day} onChange={event => setDebts(items => items.map((item, i) => i === index ? { ...item, day: event.target.value } : item))} inputMode="numeric" pattern="[0-9]*" min="1" max="31" />
                  </label>
                </div>
                <label className={labelClass}>
                  Parcelas restantes (opcional)
                  <input className={inputClass} value={debt.remainingInstallments} onChange={event => setDebts(items => items.map((item, i) => i === index ? { ...item, remainingInstallments: event.target.value } : item))} inputMode="numeric" pattern="[0-9]*" min="1" max="48" placeholder="Ex.: 6" />
                </label>
                {debts.length > 1 && (
                  <button type="button" className="justify-self-start text-sm font-medium text-destructive" onClick={() => setDebts(items => items.filter((_, i) => i !== index))}>
                    Remover compromisso
                  </button>
                )}
              </fieldset>
            ))}
            {debts.length < MAX_DEBTS && (
              <button type="button" className={secondaryClass} onClick={() => setDebts(items => [...items, { name: '', amount: '', day: '15', remainingInstallments: '' }])}>
                Adicionar cartão ou dívida
              </button>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-bold">Quer guardar para alguma meta?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Opcional. Criamos a meta para acompanhar em Metas.</p>
            </div>
            <label className={labelClass}>
              Nome da meta
              <input className={inputClass} value={goalTitle} onChange={event => setGoalTitle(event.target.value)} autoComplete="off" />
            </label>
            <label className={labelClass}>
              Valor da meta (R$)
              <input className={inputClass} value={goalTarget} onChange={event => setGoalTarget(event.target.value)} inputMode="decimal" placeholder="Ex.: 5.000,00" autoComplete="off" />
            </label>
            <label className={labelClass}>
              Já guardado (R$, opcional)
              <input className={inputClass} value={goalCurrent} onChange={event => setGoalCurrent(event.target.value)} inputMode="decimal" placeholder="0,00" autoComplete="off" />
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-bold">Confira antes de gerar o diagnóstico</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Renda e contas viram lançamentos recorrentes dos próximos 12 meses, pendentes até você dar baixa.
                Parcelas informadas viram lançamentos futuros.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-muted/60 p-3">
                <dt className="text-muted-foreground">Renda mensal</dt>
                <dd className="mt-1 text-lg font-bold">{money.format(totals.income)}</dd>
              </div>
              <div className="rounded-xl bg-muted/60 p-3">
                <dt className="text-muted-foreground">Sobra estimada</dt>
                <dd className={`mt-1 text-lg font-bold ${totals.leftover < 0 ? 'text-destructive' : ''}`}>{money.format(totals.leftover)}</dd>
              </div>
              <div className="rounded-xl bg-muted/60 p-3">
                <dt className="text-muted-foreground">Contas fixas</dt>
                <dd className="mt-1 font-bold">{money.format(totals.fixed)} · {filledBills.length} item(ns)</dd>
              </div>
              <div className="rounded-xl bg-muted/60 p-3">
                <dt className="text-muted-foreground">Cartão/dívidas</dt>
                <dd className="mt-1 font-bold">{money.format(totals.debt)}/mês · {filledDebts.length} item(ns)</dd>
              </div>
            </dl>
            {goalTarget.trim() && (
              <p className="text-sm text-muted-foreground">
                Meta: <strong className="text-foreground">{goalTitle.trim() || 'Reserva de emergência'}</strong> de {money.format(parseMoneyInput(goalTarget) ?? 0)}.
              </p>
            )}
            {(!totals.income || (!filledBills.length && !filledDebts.length)) && (
              <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                Para a nota do diagnóstico, ainda falta {totals.income ? 'registrar despesas' : 'registrar renda'}. Você pode concluir assim mesmo e completar depois.
              </p>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          {step > 0 && (
            <button type="button" className={secondaryClass} disabled={submitting || skipping} onClick={() => { setError(''); setStep(current => current - 1) }}>
              Voltar
            </button>
          )}
          {step < steps.length - 1 ? (
            <button type="button" className={primaryClass} disabled={submitting || skipping} onClick={next}>
              Continuar
            </button>
          ) : (
            <button type="button" className={primaryClass} disabled={submitting || skipping} onClick={complete}>
              {submitting ? 'Gerando diagnóstico…' : 'Concluir e ver diagnóstico'}
            </button>
          )}
        </div>
      </section>
    </main>
  )
}
