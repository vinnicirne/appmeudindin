'use client'

import { useEffect, useState } from 'react'
import { enablePushWithFeedback, hasPushRegistration, listenForPush, pushUnavailableReason, syncPushRegistration } from '@/utils/firebase/firebase'
import { toast } from 'react-hot-toast'

export function PushNotificationPrompt({ accountId }: { accountId: string }) {
  const [showPrompt, setShowPrompt] = useState(false)

  useEffect(() => {
    if (pushUnavailableReason()) return

    let disposed = false
    let unsubscribe: (() => void) | undefined
    const startListening = () => {
      if (Notification.permission !== 'granted' || unsubscribe) return
      listenForPush(payload => {
        if (!hasPushRegistration(accountId)) return
        const title = payload.notification?.title || payload.data?.title
        const body = payload.notification?.body || payload.data?.body
        if (title) toast([title, body].filter(Boolean).join('\n'), { icon: '🔔', duration: 6000 })
      }).then(stop => {
        if (disposed || unsubscribe) stop()
        else unsubscribe = stop
      }).catch(error => console.warn('Não foi possível ouvir notificações no app.', error))
    }

    const onRegistered = () => {
      setShowPrompt(false)
      startListening()
    }
    window.addEventListener('meudindin-push-registered', onRegistered)
    startListening()
    let timer: number | undefined
    if (Notification.permission === 'granted' && hasPushRegistration(accountId)) {
      syncPushRegistration(accountId).catch(error => {
        console.warn('Não foi possível atualizar a inscrição push.', error)
        if (!disposed) setShowPrompt(true)
      })
    } else if (Notification.permission !== 'denied') {
      timer = window.setTimeout(() => {
        if (!hasPushRegistration(accountId)) setShowPrompt(true)
      }, 2000)
    }

    return () => {
      disposed = true
      unsubscribe?.()
      window.clearTimeout(timer)
      window.removeEventListener('meudindin-push-registered', onRegistered)
    }
  }, [accountId])

  async function handleAccept() {
    setShowPrompt(false)
    await enablePushWithFeedback(accountId)
  }

  if (!showPrompt) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-card w-full max-w-sm rounded-3xl p-6 shadow-2xl flex flex-col gap-3 text-center mb-16 sm:mb-0 slide-in-from-bottom-10 sm:slide-in-from-bottom-0">
        <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2 relative">
          <span className="material-symbols-outlined text-3xl animate-bounce">notifications_active</span>
          <span className="absolute top-1 right-2 w-3 h-3 bg-red-500 rounded-full border-2 border-card"></span>
        </div>
        <h3 className="text-xl font-black text-foreground tracking-tight">Ative os Alertas!</h3>
        <p className="text-sm text-muted-foreground font-medium mb-2 px-2">
          Receba lembretes de contas a pagar e valores a receber neste dispositivo.
        </p>
        
        <div className="flex flex-col gap-2 w-full mt-2">
          <button 
            onClick={handleAccept} 
            className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold shadow-lg hover:scale-[1.02] transition-transform"
          >
            Sim, quero receber avisos
          </button>
          <button 
            onClick={() => setShowPrompt(false)} 
            className="w-full py-3 rounded-xl text-sm font-bold text-muted-foreground hover:bg-muted transition-colors"
          >
            Agora não
          </button>
        </div>
      </div>
    </div>
  )
}
