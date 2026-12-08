import { redirect } from 'next/navigation'
import { PENDING_ITEMS_PATH } from '@/lib/pendingItems'

export default function OverdueExpensesPage() {
  redirect(PENDING_ITEMS_PATH)
}
