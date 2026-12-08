import { redirect } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { ONBOARDING_COOKIE, shouldRedirectToOnboarding } from '@/lib/onboarding'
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
    .select('plan_status, trial_ends_at, role, is_affiliate, expires_at')
    .eq('id', user.id)
    .maybeSingle()

  const isAdmin = userData?.role === 'admin';
  const isAffiliate = userData?.is_affiliate === true;

  if (userData && userData.role !== 'admin') {
    const status = userData.plan_status;
    const trialEndsAt = userData.trial_ends_at ? new Date(userData.trial_ends_at) : null;
    const now = new Date();

    const accessExpired =
      userData.expires_at != null && new Date(userData.expires_at) <= now
    if (status === 'blocked' || status === 'expired' || (status === 'active' && accessExpired)) {
      redirect('/paywall')
    } else if (status === 'trial') {
      if (!trialEndsAt || trialEndsAt < now) {
        redirect('/paywall')
      }
    } else if (status !== 'active') {
      redirect('/paywall')
    }
  }

  if (pathname === '/app' && !isAdmin && userData) {
    const trialValid = userData.plan_status === 'trial'
      && Boolean(userData.trial_ends_at)
      && new Date(userData.trial_ends_at) >= new Date()
    const hasActivePlan =
      (userData.plan_status === 'active' &&
        !(userData.expires_at != null && new Date(userData.expires_at) <= new Date())) ||
      trialValid
    const cookieUserId = (await cookies()).get(ONBOARDING_COOKIE)?.value ?? null

    if (hasActivePlan && cookieUserId !== user.id) {
      const { count, error } = await supabase
        .from('transactions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
      const hasTransactions = error ? null : (count ?? 0) > 0
      if (shouldRedirectToOnboarding({
        pathname,
        isAdmin,
        hasActivePlan,
        hasTransactions,
        cookieUserId,
        userId: user.id,
      })) {
        redirect('/onboarding')
      }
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
