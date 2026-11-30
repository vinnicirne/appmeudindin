import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { currentReportPeriod } from '@/lib/spendingReport'
import ReportsClient from '../reports/ReportsClient'

export const metadata = {
  title: 'Saúde Financeira | Meu DinDin',
}

export default async function FinancialHealthPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return <ReportsClient key={user.id} accountId={user.id} defaultPeriod={currentReportPeriod()} view="dashboard" />
}
