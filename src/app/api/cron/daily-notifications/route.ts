export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { adminMessaging } from '@/utils/firebase/firebaseAdmin';
import { isExpiredPushToken, pushMessage } from '@/utils/firebase/pushMessage';
import { createAdminClient } from '@/utils/supabase/admin';
import { getSaoPauloDateKey, overdueExpensesQuery } from '@/infrastructure/database/overdueExpensesQuery';
import { OVERDUE_EXPENSES_PATH, overdueExpensesMessage } from '@/lib/overdueExpenses';

async function getOverdueCounts(supabase: ReturnType<typeof createAdminClient>, today: string) {
  const counts = new Map<string, number>();
  let lastId: string | undefined;

  while (true) {
    let query = overdueExpensesQuery(supabase, today, 'id, user_id').order('id').limit(500);
    if (lastId) query = query.gt('id', lastId);

    const { data, error } = await query;
    if (error) throw error;
    for (const { user_id } of data) counts.set(user_id, (counts.get(user_id) ?? 0) + 1);
    if (data.length < 500) return counts;
    lastId = data[data.length - 1].id;
  }
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }
  if (!adminMessaging) {
    return NextResponse.json({ error: 'Serviço Firebase Admin indisponível' }, { status: 503 });
  }

  try {
    const adminSupabase = createAdminClient();

    // 1. Buscar TODOS os usuários com token FCM ativo
    const { data: users, error: userError } = await adminSupabase
      .from('users')
      .select('id, fcm_token, push_enabled')
      .not('fcm_token', 'is', null)
      .eq('push_enabled', true);

    if (userError) throw userError;
    if (!users || users.length === 0) {
      return NextResponse.json({ message: 'Nenhum usuário com push configurado.' });
    }

    const today = getSaoPauloDateKey();
    const tomorrow = new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10);
    const [overdueCounts, pending, created, goalRows] = await Promise.all([
      getOverdueCounts(adminSupabase, today),
      // A data exibida dos lançamentos é a data de calendário gravada em UTC.
      adminSupabase.from('transactions').select('type, user_id')
        .gte('date', `${today}T00:00:00Z`).lt('date', `${tomorrow}T00:00:00Z`)
        .or('is_paid.is.null,is_paid.eq.false'),
      adminSupabase.from('transactions').select('user_id')
        .gte('created_at', `${today}T00:00:00-03:00`).lt('created_at', `${tomorrow}T00:00:00-03:00`),
      adminSupabase.from('goals').select('user_id, title, target_amount, current_amount').gt('current_amount', 0),
    ]);
    if (pending.error || created.error || goalRows.error) throw pending.error || created.error || goalRows.error;
    const pendingTx = pending.data;
    const todayCreatedTx = created.data;
    const goals = goalRows.data;

    let sentCount = 0;
    let failCount = 0;

    for (const user of users) {
      const userPendingTx = pendingTx?.filter(t => t.user_id === user.id) || [];
      const userIncomes = userPendingTx.filter(t => t.type === 'INCOME');
      const userExpenses = userPendingTx.filter(t => t.type === 'EXPENSE');
      const hasEngagedToday = todayCreatedTx?.some(t => t.user_id === user.id);
      
      const userGoals = goals?.filter(g => g.user_id === user.id) || [];

      let title = '';
      let body = '';
      let link = '/';

      const overdueCount = overdueCounts.get(user.id) ?? 0;
      if (overdueCount > 0) {
        title = 'Contas vencidas';
        body = overdueExpensesMessage(overdueCount);
        if (userExpenses.length > 0) {
          body += userExpenses.length === 1
            ? ' Mais 1 conta vence hoje.'
            : ` Mais ${userExpenses.length} contas vencem hoje.`;
        }
        link = OVERDUE_EXPENSES_PATH;
      }
      // Regra 1: Contas a pagar vencendo hoje (Urgente)
      else if (userExpenses.length > 0) {
        title = 'Atenção ao seu Lançamento! 🚨';
        body = `Você tem ${userExpenses.length} conta(s) a pagar vencendo HOJE.`;
        link = '/transactions';
      } 
      // Regra 2: Dinheiro a receber hoje
      else if (userIncomes.length > 0) {
        title = 'Valores a receber';
        body = `Você tem ${userIncomes.length} recebimento(s) previstos para HOJE.`;
        link = '/transactions';
      }
      // Regra 3: Se o usuário ainda não abriu o app hoje para registrar nada
      else if (!hasEngagedToday) {
        title = 'Não perca o controle! 📊';
        body = 'Você ainda não registrou nenhum gasto ou receita hoje. Que tal anotar agora?';
        link = '/add';
      }
      // Regra 4: Motivação de Meta (Metas que já passaram da metade)
      else if (userGoals.length > 0) {
        // Encontrar a primeira meta acima de 50%
        const closeGoal = userGoals.find(g => (g.current_amount / g.target_amount) >= 0.5);
        if (closeGoal) {
          const perc = Math.floor((closeGoal.current_amount / closeGoal.target_amount) * 100);
          title = 'Quase lá! 🎯';
          body = `Falta pouco! Você já atingiu ${perc}% da sua meta "${closeGoal.title}".`;
          link = '/planning';
        } else {
          // Fallback motivacional genérico
          title = 'Mantenha o foco! 🚀';
          body = 'Cada centavo guardado é um passo mais perto dos seus sonhos.';
          link = '/planning';
        }
      }

      if (title) {
        try {
          await adminMessaging.send({
            token: user.fcm_token,
            ...pushMessage(req, title, body, link),
          });
          sentCount++;
        } catch (e) {
          failCount++;
          if (isExpiredPushToken(e)) {
            const { error } = await adminSupabase.from('users')
              .update({ fcm_token: null }).eq('id', user.id).eq('fcm_token', user.fcm_token);
            if (error) console.error('Falha ao remover registro push expirado:', error);
          } else {
            console.error(`Erro ao enviar push para usuário ${user.id}:`, e);
          }
        }
      }
    }

    return NextResponse.json({ success: true, sentCount, failCount });
  } catch (error) {
    console.error('Cron erro:', error);
    return NextResponse.json({ error: 'Falha ao processar os lembretes' }, { status: 500 });
  }
}
