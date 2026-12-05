import { withDb } from '../../lib/db.js';
import { verifyAdmin } from '../../lib/auth.js';
import { json, readJson, prepareApi } from '../../lib/http.js';
import {
  countSubscriptions,
  getVapidPublicKey,
  notifyAdmin,
  removeSubscription,
  saveSubscription,
} from '../../lib/push.js';

export default async function handler(req, res) {
  if (prepareApi(req, res)) return;
  if (!(await verifyAdmin(req))) return json(res, 401, { error: 'No autorizado' });

  try {
    if (req.method === 'GET') {
      const data = await withDb(async (sql) => ({
        publicKey: await getVapidPublicKey(sql),
        devices: await countSubscriptions(sql),
      }));
      return json(res, 200, data);
    }

    const body = await readJson(req);

    if (req.method === 'POST' && body.action === 'test') {
      const result = await withDb((sql) =>
        notifyAdmin(sql, {
          title: 'Notificaciones activadas',
          body: 'Así vas a ver los avisos de nuevas reservas y votos.',
          url: '/admin',
          tag: 'test',
        }),
      );
      return json(res, 200, { ok: true, sent: result.sent });
    }

    if (req.method === 'POST') {
      await withDb((sql) => saveSubscription(sql, body.subscription, req.headers['user-agent'] || ''));
      return json(res, 200, { ok: true });
    }

    if (req.method === 'DELETE') {
      await withDb((sql) => removeSubscription(sql, body.endpoint));
      return json(res, 200, { ok: true });
    }

    return json(res, 405, { error: 'Método no permitido' });
  } catch (e) {
    console.error(e);
    return json(res, 400, { error: e.message || 'Error del servidor' });
  }
}
