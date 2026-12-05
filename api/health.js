import { SITE_MAIL_ACCOUNT, SITE_NOTIFY_EMAIL } from '../lib/config.js';
import { prepareApi, json } from '../lib/http.js';

const EXPECTED_MAIL = SITE_MAIL_ACCOUNT;

function mailOk(value) {
  return (value || '').trim().toLowerCase() === EXPECTED_MAIL;
}

export default async function handler(req, res) {
  if (prepareApi(req, res)) return;
  if (req.method !== 'GET') {
    json(res, 405, { error: 'Method not allowed' });
    return;
  }

  const smtpUser = process.env.SMTP_USER || '';
  const notify = process.env.BOOKING_NOTIFY_EMAIL || SITE_NOTIFY_EMAIL;

  json(res, 200, {
    ok: true,
    smtpConfigured: Boolean(smtpUser && process.env.SMTP_PASS),
    smtpAccountOk: mailOk(smtpUser),
    notifyEmailOk: mailOk(notify),
    mailFromOk: mailOk(extractAddress(process.env.MAIL_FROM) || smtpUser),
  });
}

function extractAddress(mailFrom) {
  if (!mailFrom) return '';
  const m = mailFrom.match(/<([^>]+)>/);
  return (m ? m[1] : mailFrom).trim();
}