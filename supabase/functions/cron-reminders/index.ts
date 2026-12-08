import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

interface DueTaskRow {
  id: number;
  user_id: string;
  title: string;
  scheduled_time: string;
  is_mit?: boolean;
}

interface SubRow {
  id: number;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

function getLocalDateAndTime(offsetHours: number): { dateKey: string; hhmm: string } {
  const shifted = new Date(Date.now() + offsetHours * 3_600_000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return { dateKey: `${y}-${m}-${d}`, hhmm: `${hh}:${mm}` };
}

Deno.serve(async (req) => {
  try {
    const cronSecret = Deno.env.get('CRON_SECRET');
    const providedApiKey = req.headers.get('apikey') ?? '';
    const secretKeysRaw = Deno.env.get('SUPABASE_SECRET_KEYS');
    const serviceKey = secretKeysRaw
      ? (JSON.parse(secretKeysRaw)['default'] as string)
      : (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');

    if (cronSecret) {
      const providedCron = req.headers.get('x-cron-secret');
      if (providedCron !== cronSecret && providedApiKey !== serviceKey) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else if (providedApiKey !== serviceKey) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:you@example.com';
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
    const tzOffsetHours = Number(Deno.env.get('REMINDER_TZ_OFFSET_HOURS') ?? '7');

    if (!vapidPublicKey || !vapidPrivateKey) {
      return Response.json({ error: 'Missing VAPID secrets' }, { status: 500 });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { dateKey, hhmm } = getLocalDateAndTime(tzOffsetHours);

    const [projRes, dailyRes] = await Promise.all([
      admin
        .from('project_tasks')
        .select('id, user_id, title, scheduled_time, is_mit')
        .eq('status', 'todo')
        .eq('scheduled_date', dateKey)
        .eq('scheduled_time', hhmm)
        .is('last_reminded_at', null),
      admin
        .from('daily_todos')
        .select('id, user_id, title, scheduled_time')
        .eq('status', 'todo')
        .eq('date_key', dateKey)
        .eq('scheduled_time', hhmm)
        .is('last_reminded_at', null),
    ]);

    const dueTasks = (projRes.data ?? []) as DueTaskRow[];
    const dueTodos = (dailyRes.data ?? []) as DueTaskRow[];
    if (dueTasks.length === 0 && dueTodos.length === 0) {
      return Response.json({ ok: true, dateKey, hhmm, sent: 0 });
    }

    const userIds = Array.from(
      new Set([...dueTasks, ...dueTodos].map((r) => r.user_id))
    );
    const { data: subsData } = await admin
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth')
      .in('user_id', userIds);

    const subsByUser = new Map<string, SubRow[]>();
    for (const s of (subsData ?? []) as SubRow[]) {
      const list = subsByUser.get(s.user_id) ?? [];
      list.push(s);
      subsByUser.set(s.user_id, list);
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    let sent = 0;
    const staleSubIds: number[] = [];

    const dispatch = async (item: DueTaskRow, label: string) => {
      const subs = subsByUser.get(item.user_id) ?? [];
      for (const sub of subs) {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify({
              title: label,
              body: `${item.scheduled_time} — ${item.title}`,
              url: '/',
              tag: `reminder-${dateKey}-${hhmm}-${item.id}`,
            })
          );
          sent += 1;
        } catch (err) {
          const code = (err as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) staleSubIds.push(sub.id);
        }
      }
    };

    for (const task of dueTasks) {
      await dispatch(task, task.is_mit ? 'LOCK TF IN · MIT' : 'LOCK TF IN · Dự án');
    }
    for (const todo of dueTodos) {
      await dispatch(todo, 'LOCK TF IN · Việc ngày');
    }

    const nowIso = new Date().toISOString();
    await Promise.all([
      dueTasks.length > 0
        ? admin
            .from('project_tasks')
            .update({ last_reminded_at: nowIso })
            .in('id', dueTasks.map((t) => t.id))
        : Promise.resolve(),
      dueTodos.length > 0
        ? admin
            .from('daily_todos')
            .update({ last_reminded_at: nowIso })
            .in('id', dueTodos.map((t) => t.id))
        : Promise.resolve(),
      staleSubIds.length > 0
        ? admin.from('push_subscriptions').delete().in('id', staleSubIds)
        : Promise.resolve(),
    ]);

    return Response.json({ ok: true, dateKey, hhmm, sent });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Internal error' },
      { status: 500 }
    );
  }
});
