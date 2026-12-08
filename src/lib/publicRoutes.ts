const exactPublicRoutes = new Set([
  '/',
  '/demo',
  '/login',
  '/cadastro',
  '/aguardando',
  '/forgot-password',
  '/update-password',
  '/auth/callback',
  '/api/register',
  '/help',
  '/termos',
  '/privacidade',
  '/reembolso',
])

export function isPublicRoute(pathname: string) {
  return exactPublicRoutes.has(pathname) || pathname === '/api/webhooks' || pathname.startsWith('/api/webhooks/')
}
