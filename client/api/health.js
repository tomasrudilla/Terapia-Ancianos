import { getMailStatus, verifySmtp } from '../lib/mail.js';
import { SITE_MAIL_ACCOUNT, SITE_NOTIFY_EMAIL } from '../lib/config.js';
import { prepareApi, json } from '../lib/http.js';

function mailOk(value) {
  return (value || '').trim().toLowerCase() === SITE_MAIL_ACCOUNT;
}

export default async function handler(req, res) {
  if (prepareApi(req, res)) return;
  if (req.method !== 'GET') {
    json(res, 405, { error: 'Method not allowed' });
    return;
  }

  const status = getMailStatus();
  const notify = process.env.BOOKING_NOTIFY_EMAIL || SITE_NOTIFY_EMAIL;
  const smtpUser = process.env.SMTP_USER || '';
  const url = req.url || '';
  const wantVerify = url.includes('verify=1');

  let smtpVerify = null;
  if (wantVerify && status.ready) {
    const v = await verifySmtp();
    smtpVerify = {
      ok: v.ok,
      error: v.ok ? null : sanitizeSmtpError(v.error),
    };
  }

  json(res, 200, {
    ok: true,
    ...status,
    notifyEmailOk: mailOk(notify) || !process.env.BOOKING_NOTIFY_EMAIL,
    mailFromOk: true,
    expectedSmtpUser: SITE_MAIL_ACCOUNT,
    smtpUserHint: smtpUser ? smtpUser.replace(/(^.).+(@.+$)/, '$1***$2') : null,
    smtpVerify,
  });
}

function sanitizeSmtpError(msg) {
  if (!msg) return 'Error desconocido';
  if (/invalid login|username and password|authentication/i.test(msg)) {
    return 'Gmail rechazó el usuario/contraseña. Revisá SMTP_PASS (contraseña de aplicación, sin espacios).';
  }
  return String(msg).slice(0, 200);
}