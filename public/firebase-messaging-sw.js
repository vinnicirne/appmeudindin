// O Firebase usa um escopo separado do Workbox, inclusive no PWA instalado.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));

const params = new URL(self.location.href).searchParams;
const firebaseConfig = {
  apiKey: params.get('apiKey'),
  projectId: params.get('projectId'),
  messagingSenderId: params.get('messagingSenderId'),
  appId: params.get('appId'),
};

// Fallback just in case URL params fail
if (!firebaseConfig.apiKey) {
  firebaseConfig.apiKey = "AIzaSyAaqCfyvVXRFyPjCZ8slK1rfcbKt5E2ixo";
  firebaseConfig.projectId = "meu-dindin-46845";
  firebaseConfig.messagingSenderId = "204395222070";
  firebaseConfig.appId = "1:204395222070:web:1096d8cdac6c9778a73497";
}

function appUrl(value) {
  try {
    const url = new URL(value || '/', self.location.origin);
    if (url.origin === self.location.origin) return url.href;
  } catch {
    // Usa a página inicial quando o destino não é válido.
  }
  return self.location.origin + '/';
}

self.addEventListener('notificationclick', event => {
  const data = event.notification.data;
  // O SDK registra o payload das notificações automáticas em FCM_MSG.
  const target = data?.meuDinDinUrl || data?.FCM_MSG?.data?.url;
  if (!target) return;

  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil((async () => {
    const url = appUrl(target);
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = clients.find(client => client.url === url);
    if (existing) return existing.focus();
    const app = clients.find(client => new URL(client.url).origin === self.location.origin);
    if (!app) return self.clients.openWindow(url);
    const navigated = await app.navigate(url);
    return navigated?.focus();
  })());
});

importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js');

firebase.initializeApp(firebaseConfig);
firebase.messaging().onBackgroundMessage(payload => {
  if (payload.notification) return; // O SDK já exibe mensagens desse tipo.
  const data = payload.data;
  if (!data?.title) return;
  return self.registration.showNotification(data.title, {
    body: data.body || '',
    icon: '/icons/icon-192x192.png',
    data: { meuDinDinUrl: appUrl(data.url) },
  });
});
