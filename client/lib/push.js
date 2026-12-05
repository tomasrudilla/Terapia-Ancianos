import webpush from 'web-push';
import { SITE_MAIL_ACCOUNT } from './config.js';

const PUSH_TIMEOUT_MS = 6000;

let vapidCache = null;

async function getVapidKeys(sql) {
  if (vapidCache) return vapidCache;

  const envPublic = process.env.VAPID_PUBLIC_KEY;
  const envPrivate = process.env.VAPID_PRIVATE_KEY;
  if (envPublic && envPrivate) {
    vapidCache = { publicKey: envPublic, privateKey: envPrivate };
    return vapidCache;
  }

  const rows = await sql`SELECT value FROM app_settings WHERE key = 'vapid_keys'`;
  if (rows.length) {
    vapidCache = JSON.parse(rows[0].value);
    return vapidCache;
  }

  const generated = webpush.generateVAPIDKeys();
  await sql`
    INSERT INTO app_settings (key, value) VALUES ('vapid_keys', ${JSON.stringify(generated)})
    ON CONFLICT (key) DO NOTHING
  `;
  const saved = await sql`SELECT value FROM app_settings WHERE key = 'vapid_keys'`;
  vapidCache = JSON.parse(saved[0].value);
  return vapidCache;
}

export function formatDayES(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  const text = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const clean = text.replace(',', '');
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export async function getVapidPublicKey(sql) {
  return (await getVapidKeys(sql)).publicKey;
}

export async function saveSubscription(sql, subscription, userAgent = '') {
  const endpoint = String(subscription?.endpoint || '');
  const p256dh = String(subscription?.keys?.p256dh || '');
  const auth = String(subscription?.keys?.auth || '');
  if (!endpoint.startsWith('https://') || !p256dh || !auth) {
    throw new Error('Suscripción inválida');
  }
  await sql`
    INSERT INTO push_subscriptions (endpoint, p256dh, auth, user_agent)
    VALUES (${endpoint}, ${p256dh}, ${auth}, ${userAgent.slice(0, 300)})
    ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth
  `;
}

export async function removeSubscription(sql, endpoint) {
  await sql`DELETE FROM push_subscriptions WHERE endpoint = ${String(endpoint || '')}`;
}

export async function countSubscriptions(sql) {
  const rows = await sql`SELECT COUNT(*)::int AS c FROM push_subscriptions`;
  return rows[0]?.c ?? 0;
}

/** Envía la notificación a todos los dispositivos del administrador. Nunca lanza error. */
export async function notifyAdmin(sql, { title, body, url = '/admin', tag }) {
  try {
    const subs = await sql`SELECT endpoint, p256dh, auth FROM push_subscriptions`;
    if (!subs.length) return { sent: 0 };

    const keys = await getVapidKeys(sql);
    const subject = process.env.VAPID_SUBJECT || `mailto:${SITE_MAIL_ACCOUNT}`;
    const payload = JSON.stringify({ title, body, url, tag });

    const results = await Promise.allSettled(
      subs.map((s) =>
        webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
          {
            vapidDetails: { subject, publicKey: keys.publicKey, privateKey: keys.privateKey },
            TTL: 60 * 60 * 24,
            urgency: 'high',
            timeout: PUSH_TIMEOUT_MS,
          },
        ),
      ),
    );

    let sent = 0;
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      if (r.status === 'fulfilled') {
        sent++;
        continue;
      }
      const code = r.reason?.statusCode;
      if (code === 404 || code === 410) {
        await removeSubscription(sql, subs[i].endpoint);
      } else {
        console.error('[push]', code || '', r.reason?.body || r.reason?.message);
      }
    }
    return { sent };
  } catch (err) {
    console.error('[push] notifyAdmin', err);
    return { sent: 0, error: err.message };
  }
}
