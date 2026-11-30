import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import { isExpiredPushToken, pushMessage } from './pushMessage'

const workerScript = readFileSync(new URL('../../../public/firebase-messaging-sw.js', import.meta.url), 'utf8')

function loadWorker() {
  const handlers: Record<string, (event: {
    notification: { data: unknown; close: () => void }
    stopImmediatePropagation: () => void
    waitUntil: (result: Promise<unknown>) => void
  }) => void> = {}
  const background = vi.fn()
  const showNotification = vi.fn()
  const openWindow = vi.fn()
  runInNewContext(workerScript, {
    URL,
    importScripts: vi.fn(),
    firebase: {
      initializeApp: vi.fn(),
      messaging: () => ({ onBackgroundMessage: background }),
    },
    self: {
      location: { href: 'https://app.example.test/firebase-messaging-sw.js', origin: 'https://app.example.test' },
      addEventListener: (type: string, handler: typeof handlers[string]) => { handlers[type] = handler },
      clients: { matchAll: async () => [], openWindow },
      registration: { showNotification },
    },
  })
  return { onBackground: background.mock.calls[0][0], handlers, showNotification, openWindow }
}

describe('notificações push do PWA', () => {
  it('usa um destino HTTPS no envio e mantém a rota interna junto ao payload', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://app.example.test')
    try {
      expect(pushMessage(new Request('http://localhost:3000'), 'Lembrete', 'Uma conta vence hoje', '/transactions')).toMatchObject({
        notification: { title: 'Lembrete', body: 'Uma conta vence hoje' },
        data: { url: '/transactions' },
        webpush: { fcmOptions: { link: 'https://app.example.test/transactions' } },
      })
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('só elimina inscrições com erros definitivos de token', () => {
    expect(isExpiredPushToken({ code: 'messaging/registration-token-not-registered' })).toBe(true)
    expect(isExpiredPushToken({ code: 'messaging/invalid-argument' })).toBe(false)
    expect(isExpiredPushToken({ code: 'messaging/server-unavailable' })).toBe(false)
  })

  it('evita duplicar o aviso exibido pelo SDK e exibe mensagens que trazem apenas dados', () => {
    const { onBackground, showNotification } = loadWorker()
    onBackground({ notification: { title: 'Automática' } })
    expect(showNotification).not.toHaveBeenCalled()

    onBackground({ data: { title: 'Lembrete', body: 'Contas a pagar', url: '/transactions' } })
    expect(showNotification).toHaveBeenCalledExactlyOnceWith('Lembrete', {
      body: 'Contas a pagar',
      icon: '/icons/icon-192x192.png',
      data: { meuDinDinUrl: 'https://app.example.test/transactions' },
    })
  })

  it('abre a rota da instalação atual e impede destinos externos', async () => {
    const { handlers, openWindow } = loadWorker()
    const waitUntil = vi.fn()
    const close = vi.fn()
    const stopImmediatePropagation = vi.fn()
    const event = { notification: { data: {}, close }, waitUntil, stopImmediatePropagation }

    event.notification.data = { FCM_MSG: { data: { url: '/transactions' } } }
    handlers.notificationclick(event)
    await waitUntil.mock.calls[0][0]
    expect(openWindow).toHaveBeenLastCalledWith('https://app.example.test/transactions')
    expect(close).toHaveBeenCalled()

    event.notification.data = { meuDinDinUrl: 'https://external.example.test/' }
    handlers.notificationclick(event)
    await waitUntil.mock.calls[1][0]
    expect(openWindow).toHaveBeenLastCalledWith('https://app.example.test/')
  })
})
