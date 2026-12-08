import type { MessagePayload } from 'firebase/messaging'
import toast from 'react-hot-toast'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAaqCfyvVXRFyPjCZ8slK1rfcbKt5E2ixo",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'meu-dindin-46845',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '204395222070',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:204395222070:web:1096d8cdac6c9778a73497',
}
const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || 'BKZuJ5WD0SesPlNJUE7FJkLNZqbKpbtvzTQITljisBvtneQ84qS35F9dDoAyaNoo_-KWAHD_bLUxCW0tYMPIQi8'
const registrationOwnerKey = 'meudindin-push-account'

export function pushUnavailableReason() {
  if (typeof window === 'undefined') return 'Notificações disponíveis no app.'
  if (!window.isSecureContext) return 'Abra o app por HTTPS para ativar as notificações.'

  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone
  if (appleMobile && !standalone) return 'Adicione o Meu DinDin à Tela de Início e abra o app instalado.'

  if (!('serviceWorker' in navigator) || !('Notification' in window) || !('PushManager' in window)) {
    return 'Este navegador não oferece suporte a notificações push.'
  }
  return null
}

export function hasPushRegistration(accountId: string) {
  try {
    return localStorage.getItem(registrationOwnerKey) === accountId
  } catch {
    return false
  }
}

export type PushNotificationState = {
  status: 'unavailable' | 'denied' | 'default' | 'granted-unregistered' | 'granted-registered'
  label: string
  description: string
  actionLabel: string
}

export function getPushNotificationState(accountId: string): PushNotificationState {
  const unavailable = pushUnavailableReason()
  if (unavailable) {
    return {
      status: 'unavailable',
      label: 'Indisponível neste dispositivo',
      description: unavailable,
      actionLabel: 'Ver instruções',
    }
  }

  if (Notification.permission === 'denied') {
    return {
      status: 'denied',
      label: 'Bloqueadas no dispositivo',
      description: 'Libere as notificações do Meu DinDin nas configurações do navegador ou do aparelho e volte aqui.',
      actionLabel: 'Ver instruções',
    }
  }

  if (Notification.permission === 'default') {
    return {
      status: 'default',
      label: 'Ainda não ativadas',
      description: 'Ative para receber alertas neste dispositivo.',
      actionLabel: 'Ativar',
    }
  }

  if (hasPushRegistration(accountId)) {
    return {
      status: 'granted-registered',
      label: 'Ativadas neste dispositivo',
      description: 'Este dispositivo está registrado para receber alertas.',
      actionLabel: 'Atualizar registro',
    }
  }

  return {
    status: 'granted-unregistered',
    label: 'Permissão concedida',
    description: 'Toque para concluir o registro deste dispositivo.',
    actionLabel: 'Concluir ativação',
  }
}

async function loadMessaging() {
  const [app, messaging] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  if (!await messaging.isSupported()) throw new Error('Este navegador não oferece suporte a notificações push.')
  const name = 'meudindin-push'
  const firebaseApp = app.getApps().find(entry => entry.name === name) || app.initializeApp(firebaseConfig, name)
  return { sdk: messaging, instance: messaging.getMessaging(firebaseApp) }
}

async function registerPushWorker() {
  const params = new URLSearchParams(firebaseConfig)
  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js?' + params, {
    scope: '/firebase-cloud-messaging-push-scope',
    updateViaCache: 'none',
  })

  if (registration.active?.state === 'activated') return registration
  const worker = registration.installing || registration.waiting || registration.active
  if (!worker) throw new Error('O serviço de notificações não iniciou. Tente novamente.')

  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => finish(new Error('O serviço de notificações demorou para iniciar. Tente novamente.')), 12_000)
    function finish(error?: Error) {
      clearTimeout(timer)
      worker?.removeEventListener('statechange', onStateChange)
      if (error) reject(error)
      else resolve()
    }
    function onStateChange() {
      if (worker?.state === 'activated') finish()
      if (worker?.state === 'redundant') finish(new Error('O serviço de notificações não iniciou. Tente novamente.'))
    }
    worker.addEventListener('statechange', onStateChange)
    onStateChange()
  })
  return registration
}

export async function syncPushRegistration(accountId: string) {
  const [{ sdk, instance }, registration] = await Promise.all([loadMessaging(), registerPushWorker()])
  const token = await sdk.getToken(instance, { vapidKey, serviceWorkerRegistration: registration })
  if (!token) throw new Error('Não foi possível registrar este dispositivo no Firebase.')

  const response = await fetch('/api/push/save-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, accountId }),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || !result.success) throw new Error(result.error || 'Não foi possível salvar as notificações. Entre novamente e tente outra vez.')

  try {
    localStorage.setItem(registrationOwnerKey, accountId)
  } catch {
    // O cadastro no servidor já foi concluído.
  }
  window.dispatchEvent(new Event('meudindin-push-registered'))
}

export async function enablePushWithFeedback(accountId: string) {
  const toastId = 'push-registration'
  const unavailable = pushUnavailableReason()
  if (unavailable) {
    toast.error(unavailable, { id: toastId })
    return false
  }

  try {
    // No iOS, o pedido de permissão precisa começar no clique do usuário.
    const permission = Notification.permission === 'default'
      ? await Notification.requestPermission()
      : Notification.permission
    if (permission !== 'granted') {
      toast.error(
        permission === 'denied' ? 'Permita as notificações deste app nas configurações do dispositivo.' : 'Permissão para notificações não concedida.',
        { id: toastId },
      )
      return false
    }

    toast.loading('Configurando notificações…', { id: toastId })
    await syncPushRegistration(accountId)
    toast.success('Notificações ativadas neste dispositivo.', { id: toastId })
    return true
  } catch (error) {
    const message = error instanceof Error && !('code' in error) && error.name !== 'TypeError'
      ? error.message
      : 'Falha ao registrar as notificações. Verifique a conexão e tente novamente.'
    toast.error(message, { id: toastId })
    return false
  }
}

export async function listenForPush(callback: (payload: MessagePayload) => void) {
  const { sdk, instance } = await loadMessaging()
  return sdk.onMessage(instance, callback)
}
