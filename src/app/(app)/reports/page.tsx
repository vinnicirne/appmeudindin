import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { currentReportPeriod } from '@/lib/spendingReport'
import ReportsClient from './ReportsClient'

export default async function ReportsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return <ReportsClient key={user.id} accountId={user.id} defaultPeriod={currentReportPeriod()} view="reports" />
}
