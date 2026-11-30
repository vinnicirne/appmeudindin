export function pushMessage(request: Request, title: string, body: string, path: string) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || request.url
  const url = new URL(path, origin)
  return {
    notification: { title, body },
    data: { url: path },
    webpush: {
      notification: { icon: '/icons/icon-192x192.png' },
      ...(url.protocol === 'https:' ? { fcmOptions: { link: url.href } } : {}),
    },
  }
}

export function isExpiredPushToken(error: unknown) {
  if (!error || typeof error !== 'object' || !('code' in error)) return false
  return error.code === 'messaging/registration-token-not-registered' ||
    error.code === 'messaging/invalid-registration-token'
}
