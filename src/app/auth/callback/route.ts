export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const requestedNext = searchParams.get('next') ?? '/update-password'
  const next = requestedNext === '/' ? '/app' : requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/update-password'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Se der erro ou não tiver código, volta pro login
  return NextResponse.redirect(`${origin}/login?error=O link expirou ou é inválido.`)
}
