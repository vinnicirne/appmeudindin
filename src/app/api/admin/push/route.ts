export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { adminMessaging } from '@/utils/firebase/firebaseAdmin';
import { isExpiredPushToken, pushMessage } from '@/utils/firebase/pushMessage';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';

// Basic rate limiting map (In a real app, use Redis)
const rateLimitMap = new Map<string, number>();

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const { data: userData } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (userData?.role !== 'admin') {
      return NextResponse.json({ error: 'Permissão negada' }, { status: 403 });
    }

    // Rate Limiting (1 request per minute per user)
    const now = Date.now();
    const lastRequest = rateLimitMap.get(user.id);
    if (lastRequest && now - lastRequest < 60000) {
      return NextResponse.json({ error: 'Muitas requisições. Aguarde um minuto.' }, { status: 429 });
    }
    rateLimitMap.set(user.id, now);

    const { title, body } = await req.json();

    const t = String(title || '').trim();
    const b = String(body || '').trim();
    if (!t || !b || t.length > 100 || b.length > 500) {
      return NextResponse.json({ error: 'Payload inválido (título max 100, corpo max 500)' }, { status: 400 });
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Erro de configuração do servidor' }, { status: 500 });
    }

    if (!adminMessaging) {
      return NextResponse.json({ error: 'Serviço Firebase Admin (Push) não está configurado. Verifique as variáveis de ambiente.' }, { status: 500 });
    }
    const adminSupabase = createAdminClient();
    const message = pushMessage(req, t, b, '/');
    let sentCount = 0;
    let failCount = 0;
    let cursor: string | undefined;

    while (true) {
      let query = adminSupabase.from('users').select('id, fcm_token')
        .not('fcm_token', 'is', null).eq('push_enabled', true).order('id').limit(500);
      if (cursor) query = query.gt('id', cursor);
      const { data: users, error } = await query;
      if (error) throw error;
      if (!users.length) break;
      cursor = users.at(-1)?.id;

      const response = await adminMessaging.sendEachForMulticast({
        ...message,
        tokens: users.map(user => user.fcm_token),
      });
      sentCount += response.successCount;
      failCount += response.failureCount;
      const expired = response.responses.flatMap((result, index) =>
        isExpiredPushToken(result.error) ? [users[index].fcm_token] : [],
      );
      if (expired.length) {
        const { error } = await adminSupabase.from('users').update({ fcm_token: null }).in('fcm_token', expired);
        if (error) console.error('Falha ao remover registros push expirados:', error);
      }
    }

    return NextResponse.json({ success: true, sentCount, failCount });
  } catch (error) {
    console.error('Falha no envio de notificações:', error);
    return NextResponse.json({ error: 'Falha no envio de notificações' }, { status: 500 });
  }
}
