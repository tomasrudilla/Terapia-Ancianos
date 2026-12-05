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

function smtpAuth() {
  return {
    user: String(process.env.SMTP_USER || SITE_MAIL_ACCOUNT).trim(),
    pass: String(process.env.SMTP_PASS || '')
      .trim()
      .replace(/\s/g, ''),
  };
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = port === 465;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure,
    requireTLS: !secure,
    auth: smtpAuth(),
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  });
}

function getTransporter() {
  if (!getMailStatus().ready) return null;
  if (!transporterPromise) {
    transporterPromise = createTransporter();
  }
  return transporterPromise;
}

/** Prueba login SMTP (sin enviar correo). */
export async function verifySmtp() {
  const status = getMailStatus();
  if (!status.ready) {
    return { ok: false, error: status.message };
  }
  try {
    const transport = createTransporter();
    await transport.verify();
    transporterPromise = transport;
    return { ok: true };
  } catch (err) {
    transporterPromise = null;
    const msg = err?.message || String(err);
    console.error('[mail] verify', msg);
    return { ok: false, error: msg };
  }
}

export async function sendEmail({ to, subject, html, text }) {
  const misconfigured = mailMisconfiguredReason();
  if (misconfigured) {
    console.error('[mail]', misconfigured, '— no se envió:', subject, '→', to);
    return { ok: false, skipped: true, misconfigured: true, error: misconfigured };
  }

  const transport = getTransporter();
  if (!transport) {
    const msg = 'Transporte SMTP no disponible';
    console.warn('[mail]', msg, subject, '→', to);
    return { ok: false, skipped: true, error: msg };
  }

  try {
    await transport.sendMail({
      from: mailFromAddress(),
      to: Array.isArray(to) ? to.join(', ') : to,
      subject,
      text,
      html,
    });
    return { ok: true };
  } catch (err) {
    transporterPromise = null;
    const msg = err?.message || String(err);
    console.error('[mail] sendMail', msg, '→', to);
    return { ok: false, error: msg };
  }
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
    clientResult.error ||
    adminResult.error ||
    mailMisconfiguredReason() ||
    (!ok ? 'No se pudo enviar uno o ambos correos.' : null);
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
