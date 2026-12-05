import { getMailStatus } from '../lib/mail.js';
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

  json(res, 200, {
    ok: true,
    ...status,
    notifyEmailOk: mailOk(notify) || !process.env.BOOKING_NOTIFY_EMAIL,
    mailFromOk: true,
    expectedSmtpUser: SITE_MAIL_ACCOUNT,
    smtpUserHint: smtpUser ? smtpUser.replace(/(^.).+(@.+$)/, '$1***$2') : null,
  });
}