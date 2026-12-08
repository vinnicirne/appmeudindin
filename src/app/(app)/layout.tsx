import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { createClient } from '@/utils/supabase/server'
import Sidebar from "@/components/layout/SidebarClient";
import { BottomNav } from "@/components/layout/BottomNav";
import { Header } from "@/components/layout/Header";
import { OverdueExpensesAlert } from "@/components/layout/OverdueExpensesAlert";
import { PushNotificationPrompt } from "@/components/ui/PushNotificationPrompt";
import { FloatingActionButton } from "@/components/ui/FloatingActionButton";
import { SwipeNavigation } from "@/components/layout/SwipeNavigation";
import { QueryProvider } from "@/components/providers/QueryProvider";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get('x-pathname')
  let supabase
  let user = null
  try {
    supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    user = data.user
  } catch {
    if (pathname === '/') return <>{children}</>
    redirect('/login')
  }
  if (!user && pathname === '/') {
    return <>{children}</>
  }
  if (!user || !supabase) {
    redirect('/login')
  }

  const { data: userData } = await supabase
    .from('users')
    .select('plan_status, trial_ends_at, role, is_affiliate')
    .eq('id', user.id)
    .maybeSingle()

  const isAdmin = userData?.role === 'admin';
  const isAffiliate = userData?.is_affiliate === true;

  if (userData && userData.role !== 'admin') {
    const status = userData.plan_status;
    const trialEndsAt = userData.trial_ends_at ? new Date(userData.trial_ends_at) : null;
    const now = new Date();

    if (status === 'blocked' || status === 'expired') {
      redirect('/paywall')
    } else if (status === 'trial') {
      if (!trialEndsAt || trialEndsAt < now) {
        redirect('/paywall')
      }
    } else if (status !== 'active') {
      redirect('/paywall')
    }
  }

  return (
    <div className="app-shell flex flex-col sm:flex-row min-h-screen w-full bg-background">
      <PushNotificationPrompt accountId={user.id} />
      <Sidebar isAdmin={isAdmin} isAffiliate={isAffiliate} />
      <div className="app-shell-content flex-1 flex flex-col min-h-0 overflow-y-auto pb-20 sm:pb-0">
        <div className="app-shell-navigation contents">
          <Header accountId={user.id} isAdmin={isAdmin} isAffiliate={isAffiliate} />
        </div>
        <SwipeNavigation>
          <QueryProvider key={user.id}>
            <OverdueExpensesAlert />
            {children}
          </QueryProvider>
        </SwipeNavigation>
      </div>
      <div className="app-shell-navigation contents">
        <BottomNav />
        <FloatingActionButton />
      </div>
    </div>
  );
}
