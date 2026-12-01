/**
 * Sends emails through Gmail SMTP (Nodemailer), configured by SMTP_USER / SMTP_PASS in backend/.env.
 *
 * Rules:
 *  - Email is optional. Without SMTP settings, or when Gmail fails, sendMail() logs ONE short
 *    warning and returns { sent: false }. It never throws, so sign-up and sign-in never break.
 *  - The SMTP address and password are never printed or logged.
 *  - Addresses on reserved test domains (.test, .example, .invalid, .localhost, example.com/org/net)
 *    are skipped, so the demo account does not cause bounce emails.
 *  - sendInBackground() lets a route answer the browser first and send the email afterwards.
 */
import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

let transport = null;
let testTransport = null;
const pending = new Set();

/** True when both SMTP_USER and SMTP_PASS are set (or a test transport is installed). */
export function isEmailConfigured() {
  return !!testTransport || (!!env.SMTP_USER && !!env.SMTP_PASS);
}

function getTransport() {
  if (testTransport) return testTransport;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465, // 465 = TLS from the start; 587 upgrades with STARTTLS
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      // A slow or blocked connection must not keep a request (or the resend button) waiting long
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }
  return transport;
}

const RESERVED_DOMAIN = /(\.(test|example|invalid|localhost)|@example\.(com|org|net))$/i;

/** Short, credential-free description of a sending error for the console. */
function describeError(err) {
  if (err?.code === 'EAUTH' || err?.responseCode === 535) {
    return 'Gmail rejected the login. Check SMTP_USER and that SMTP_PASS is a Gmail App Password (see README, "Emails").';
  }
  if (['ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'EDNS', 'ECONNREFUSED', 'ENOTFOUND'].includes(err?.code)) {
    return `could not reach ${env.SMTP_HOST}:${env.SMTP_PORT} (${err.code}). Check the internet connection or firewall.`;
  }
  return (err?.code ? `${err.code}: ` : '') + String(err?.message || err).split('\n')[0].slice(0, 160);
}

let warnedNotConfigured = false;

/**
 * Send one email. Resolves to { sent: true } or { sent: false, reason }; never rejects.
 * @param {{ to: string, subject: string, html: string, text: string }} message
 */
export async function sendMail({ to, subject, html, text }) {
  if (!isEmailConfigured()) {
    if (!warnedNotConfigured && env.NODE_ENV !== 'test') {
      console.warn('[email] Email is off (SMTP_USER / SMTP_PASS not set in backend/.env). Sign-up and sign-in work without it.');
      warnedNotConfigured = true;
    }
    return { sent: false, reason: 'not-configured' };
  }
  if (RESERVED_DOMAIN.test(to)) return { sent: false, reason: 'reserved-domain' };

  try {
    await getTransport().sendMail({
      from: { name: env.EMAIL_FROM_NAME, address: env.SMTP_USER || 'no-reply@localhost' },
      to,
      subject,
      html,
      text,
    });
    return { sent: true };
  } catch (err) {
    console.warn(`[email] Could not send "${subject}": ${describeError(err)}`);
    return { sent: false, reason: 'failed' };
  }
}

/** Run an email job after the response has been sent; errors are swallowed (already logged). */
export function sendInBackground(job) {
  const p = Promise.resolve()
    .then(job)
    .catch((err) => console.warn(`[email] ${describeError(err)}`))
    .finally(() => pending.delete(p));
  pending.add(p);
}

/** Tests: wait until all background emails have finished. */
export async function flushEmails() {
  while (pending.size) await Promise.all([...pending]);
}

/** Tests: replace Gmail with a fake transport ({ sendMail(msg) }), or null to restore. */
export function setTestTransport(t) {
  testTransport = t;
}
