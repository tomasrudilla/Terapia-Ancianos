import { withDb } from '../../lib/db.js';
import { verifyAdmin } from '../../lib/auth.js';
import { json, prepareApi } from '../../lib/http.js';
import { todayISOInTimezone } from '../../lib/dates.js';

export default async function handler(req, res) {
  if (prepareApi(req, res)) return;
  if (!(await verifyAdmin(req))) return json(res, 401, { error: 'No autorizado' });
  if (req.method !== 'GET') return json(res, 405, { error: 'Método no permitido' });

  try {
    const today = todayISOInTimezone();
    const stats = await withDb(async (sql) => {
      const bookings = await sql`
        SELECT
          COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed,
          COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled
        FROM bookings
      `;
      const votes = await sql`SELECT COUNT(*)::int AS total FROM event_votes`;
      const upcomingEvents = await sql`
        SELECT COUNT(*)::int AS total FROM events WHERE event_type = 'event' AND event_date >= ${today}
      `;
      const blocks = await sql`SELECT COUNT(*)::int AS total FROM blocked_slots WHERE block_date >= ${today}`;
      return {
        bookings_confirmed: bookings[0]?.confirmed ?? 0,
        bookings_cancelled: bookings[0]?.cancelled ?? 0,
        votes_total: votes[0]?.total ?? 0,
        events_upcoming: upcomingEvents[0]?.total ?? 0,
        blocks_upcoming: blocks[0]?.total ?? 0,
      };
    });
    return json(res, 200, { stats });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: e.message || 'Error del servidor' });
  }
}
