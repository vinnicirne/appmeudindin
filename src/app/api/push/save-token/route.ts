export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const payload = await req.json().catch(() => null);
    const token = payload?.token;
    if (typeof token !== 'string' || !token.trim() || token.length > 4096 || /\s/.test(token)) {
      return NextResponse.json({ error: 'Registro do dispositivo inválido' }, { status: 400 });
    }
    if (payload.accountId !== undefined && payload.accountId !== user.id) {
      return NextResponse.json({ error: 'A conta mudou. Entre novamente e tente outra vez.' }, { status: 403 });
    }
    const admin = createAdminClient();
    // A mesma inscrição pode ser reutilizada ao trocar de conta no aparelho.
    const release = await admin.from('users').update({ fcm_token: null })
      .eq('fcm_token', token).neq('id', user.id);
    if (release.error) throw release.error;

    const { data, error } = await admin
      .from('users')
      .update({ fcm_token: token, push_enabled: true })
      .eq('id', user.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: 'Perfil da conta indisponível' }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Falha ao salvar o registro push:', error);
    return NextResponse.json({ error: 'Não foi possível salvar as notificações deste dispositivo.' }, { status: 500 });
  }
}
