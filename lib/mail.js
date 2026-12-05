import nodemailer from 'nodemailer';
import {
  APP_NAME,
  SITE_MAIL_ACCOUNT,
  SITE_MAIL_FROM,
  SITE_NOTIFY_EMAIL,
} from './config.js';

function normalizeEmail(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function bookingNotifyEmail() {
  const env = normalizeEmail(process.env.BOOKING_NOTIFY_EMAIL);
  if (env === normalizeEmail(SITE_MAIL_ACCOUNT)) return SITE_MAIL_ACCOUNT;
  return SITE_NOTIFY_EMAIL;
}

const LEGACY_SMTP_BLOCKED = new Set(['tomasrudilla@gmail.com']);

function smtpUserNormalized() {
  return normalizeEmail(process.env.SMTP_USER);
}

function smtpAccountOk() {
  return smtpUserNormalized() === normalizeEmail(SITE_MAIL_ACCOUNT);
}

/** Estado SMTP del deploy actual (para /api/health y diagnóstico). */
export function getMailStatus() {
  const hasPass = Boolean(String(process.env.SMTP_PASS || '').trim());
  const hasUser = Boolean(String(process.env.SMTP_USER || '').trim());
  const user = smtpUserNormalized();
  const expected = normalizeEmail(SITE_MAIL_ACCOUNT);

  if (!hasUser || !hasPass) {
    return {
      ready: false,
      smtpConfigured: false,
      smtpAccountOk: false,
      message:
        'En este proyecto de Vercel faltan SMTP_USER o SMTP_PASS. Agregalos en el proyecto que atiende www.gerontologiayfamilia.com (no solo en otro deploy).',
    };
  }

  if (LEGACY_SMTP_BLOCKED.has(user)) {
    return {
      ready: false,
      smtpConfigured: true,
      smtpAccountOk: false,
      message:
        'SMTP_USER sigue siendo tomasrudilla@gmail.com. Reemplazalo por gerontologiayfamilia.ar@gmail.com y la contraseña de aplicación de esa cuenta.',
    };
  }

  if (user !== expected) {
    return {
      ready: false,
      smtpConfigured: true,
      smtpAccountOk: false,
      message: `SMTP_USER debe ser exactamente ${SITE_MAIL_ACCOUNT} (valor actual distinto).`,
    };
  }

  return {
    ready: true,
    smtpConfigured: true,
    smtpAccountOk: true,
    message: 'Listo para enviar correo desde gerontologiayfamilia.ar@gmail.com.',
  };
}

function mailFromAddress() {
  return SITE_MAIL_FROM;
}

function mailMisconfiguredReason() {
  const status = getMailStatus();
  return status.ready ? null : status.message;
}

let transporterPromise = null;

function getTransporter() {
  if (!getMailStatus().ready) return null;
  if (!transporterPromise) {
    const port = Number(process.env.SMTP_PORT || 587);
    transporterPromise = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: {
        user: SITE_MAIL_ACCOUNT,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporterPromise;
}

export async function sendEmail({ to, subject, html, text }) {
  const misconfigured = mailMisconfiguredReason();
  if (misconfigured) {
    console.error('[mail]', misconfigured, '— no se envió:', subject, '→', to);
    return { ok: false, skipped: true, misconfigured: true };
  }

  const transport = getTransporter();
  if (!transport) {
    console.warn('[mail] SMTP no configurado (SMTP_USER / SMTP_PASS); no se envió:', subject, '→', to);
    return { ok: false, skipped: true };
  }

  await transport.sendMail({
    from: mailFromAddress(),
    to: Array.isArray(to) ? to.join(', ') : to,
    subject,
    text,
    html,
  });
  return { ok: true };
}

function fmtBookingDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

async function sendEmailPair(clientPayload, adminPayload) {
  const clientResult = await sendEmail(clientPayload);
  const adminResult = await sendEmail(adminPayload);
  const ok = Boolean(clientResult.ok && adminResult.ok);
  const reason =
    clientResult.misconfigured || adminResult.misconfigured
      ? mailMisconfiguredReason()
      : !clientResult.ok || !adminResult.ok
        ? 'No se pudo enviar uno o ambos correos (revisá SMTP_PASS y /api/health).'
        : null;
  return { ok, reason };
}

export async function sendBookingConfirmationEmails(booking) {
  const { booking_date, booking_time, client_name, client_email, client_phone, notes } = booking;
  const dateLabel = fmtBookingDate(booking_date);
  const phoneLine = client_phone ? `\nTeléfono: ${client_phone}` : '';
  const notesLine = notes ? `\nNotas: ${notes}` : '';

  const clientText = `Hola ${client_name},

Tu reserva en ${APP_NAME} quedó confirmada.

Fecha: ${dateLabel}
Horario: ${booking_time} hs

Si necesitás reprogramar, respondé a este correo o contactanos por WhatsApp.

Gracias,
${APP_NAME}`;

  const clientHtml = clientText.replace(/\n/g, '<br>');

  const adminText = `Nueva reserva de sesión individual en ${APP_NAME}.

Cliente: ${client_name}
Email: ${client_email}${phoneLine}
Fecha: ${dateLabel}
Horario: ${booking_time} hs${notesLine}`;

  const adminHtml = adminText.replace(/\n/g, '<br>');

  return sendEmailPair(
    {
      to: client_email,
      subject: `Reserva confirmada — ${APP_NAME}`,
      text: clientText,
      html: clientHtml,
    },
    {
      to: bookingNotifyEmail(),
      subject: `Nueva reserva: ${client_name} (${booking_date} ${booking_time})`,
      text: adminText,
      html: adminHtml,
    },
  );
}

export async function sendEventVoteEmails({ voter_name, voter_email, event, vote_count }) {
  const dateLabel = fmtBookingDate(event.event_date);
  const schedule = `${event.start_time} hs`;
  const descLine = event.description ? `\n\n${event.description}` : '';

  const voterText = `Hola ${voter_name},

Recibimos tu interés en sumarte al espacio grupal. Para confirmar tu lugar y asegurar el cupo, te escribo por WhatsApp para coordinar una pequeña seña.

Fecha: ${dateLabel}
Horario: ${schedule}

Si necesitás reprogramar o tenés alguna duda, respondé a este correo o contactanos por WhatsApp.

Gracias,
${APP_NAME}`;

  const voterHtml = voterText.replace(/\n/g, '<br>');

  const adminText = `Nuevo voto por evento grupal en ${APP_NAME}.

Evento: ${event.title}
Fecha: ${dateLabel}
Horario: ${event.start_time} – ${event.end_time} hs
Votos actuales: ${vote_count}

Votante: ${voter_name}
Email: ${voter_email}${descLine}`;

  const adminHtml = adminText.replace(/\n/g, '<br>');

  return sendEmailPair(
    {
      to: voter_email,
      subject: `Próximos pasos para tu reserva grupal — ${APP_NAME}`,
      text: voterText,
      html: voterHtml,
    },
    {
      to: bookingNotifyEmail(),
      subject: `Nuevo voto grupal: ${event.title} (${voter_name})`,
      text: adminText,
      html: adminHtml,
    },
  );
}
