import { withDb } from '../lib/db.js';
import { json, readJson, prepareApi } from '../lib/http.js';
import { getAvailability } from '../lib/availability.js';
import { sendBookingConfirmationEmails } from '../lib/mail.js';
import { formatDayES, notifyAdmin } from '../lib/push.js';

export default async function handler(req, res) {
  if (prepareApi(req, res)) return;
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });

  try {
    const body = await readJson(req);
    const date = String(body.date || '').trim();
    const time = String(body.time || '').trim();
    const client_name = String(body.client_name || '').trim();
    const client_email = String(body.client_email || '').trim();
    const client_phone = String(body.client_phone || '').trim();
    const notes = String(body.notes || '').trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
      return json(res, 400, { error: 'Fecha u hora inválida' });
    }
    if (!client_name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client_email)) {
      return json(res, 400, { error: 'Completá nombre y email válido' });
    }
    if (date < new Date().toISOString().slice(0, 10)) {
      return json(res, 400, { error: 'No se pueden reservar fechas pasadas' });
    }

    await withDb(async (sql) => {
      const available = await getAvailability(sql, date);
      if (!available.includes(time)) {
        json(res, 409, { error: 'Ese horario ya no está disponible' });
        return;
      }
      try {
        await sql`
          INSERT INTO bookings (booking_date, booking_time, client_name, client_email, client_phone, notes)
          VALUES (${date}, ${time}, ${client_name}, ${client_email}, ${client_phone || null}, ${notes || null})
        `;
      } catch {
        json(res, 409, { error: 'Ese horario acaba de ser reservado. Elegí otro.' });
        return;
      }

      let mailResult = { ok: true };
      try {
        mailResult = await sendBookingConfirmationEmails({
          booking_date: date,
          booking_time: time,
          client_name,
          client_email,
          client_phone,
          notes,
        });
      } catch (mailErr) {
        console.error('[book] email', mailErr);
        mailResult = { ok: false, reason: mailErr.message };
      }
      if (!mailResult.ok) {
        console.error('[book] email skipped:', mailResult.reason);
      }

      await notifyAdmin(sql, {
        title: 'Nueva reserva de sesión individual',
        body: `${client_name} · ${formatDayES(date)} · ${time} h`,
        url: '/admin',
        tag: `booking-${date}-${time}`,
      });

      json(res, 200, {
        ok: true,
        message: mailResult.ok
          ? '¡Reserva confirmada! Te enviamos la confirmación por email.'
          : '¡Reserva confirmada! (El correo no se pudo enviar; revisá la configuración SMTP del servidor.)',
        emailSent: mailResult.ok,
        booking: { date, time, name: client_name },
      });
    });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: e.message || 'Error del servidor' });
  }
}
