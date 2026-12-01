/**
 * Email templates (HTML + plain text) in the app's style: warm brown accent, cream page,
 * serif headings. Email apps ignore <style> blocks and web fonts, so everything is inline
 * styles on a simple table layout with safe fallback fonts.
 * Every template returns { subject, html, text }.
 */
import { env } from '../../config/env.js';

const APP = 'Smart Pet Care System';
const C = {
  accent: '#622b14',
  accentSoft: '#f3e6dc',
  page: '#faf6f1',
  card: '#ffffff',
  text: '#2b1d16',
  muted: '#6f5d52',
  border: '#eadfd5',
};
const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS = "'DM Sans', 'Segoe UI', Arial, Helvetica, sans-serif";

/** Escape text placed inside HTML. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

function button(href, label) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td style="border-radius:10px;background:${C.accent}">
<a href="${esc(href)}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px">${esc(label)}</a>
</td></tr></table>`;
}

function paragraph(html) {
  return `<p style="margin:0 0 14px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.text}">${html}</p>`;
}

function small(html) {
  return `<p style="margin:0 0 10px;font-family:${SANS};font-size:13px;line-height:1.55;color:${C.muted}">${html}</p>`;
}

/** Page frame shared by every email. `preheader` is the grey preview line in the inbox list. */
function layout({ title, preheader, body }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${C.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}">
<tr><td align="center" style="padding:28px 14px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
    <tr><td style="padding:0 4px 18px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="width:40px;height:40px;background:${C.accent};border-radius:12px;text-align:center;font-size:20px;line-height:40px">🐾</td>
        <td style="padding-left:12px;font-family:${SERIF};font-size:18px;font-weight:700;color:${C.text}">${APP}</td>
      </tr></table>
    </td></tr>
    <tr><td style="background:${C.card};border:1px solid ${C.border};border-radius:16px;padding:30px 28px">
      <h1 style="margin:0 0 16px;font-family:${SERIF};font-size:24px;line-height:1.3;color:${C.text}">${esc(title)}</h1>
      ${body}
    </td></tr>
    <tr><td style="padding:18px 6px 0;font-family:${SANS};font-size:12px;line-height:1.5;color:${C.muted};text-align:center">
      ${APP}: AI pet care for cats and dogs.<br>You received this email because of activity on your ${APP} account.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'there';

/** Welcome email after sign-up. */
export function welcomeEmail({ name }) {
  const url = `${env.APP_URL}/dashboard`;
  const subject = `Welcome to ${APP}`;
  const html = layout({
    title: `Welcome, ${firstName(name)}!`,
    preheader: `Your ${APP} account is ready.`,
    body:
      paragraph(`Thank you for joining <strong>${APP}</strong>. Your account is ready, and here is what you can do:`) +
      `<ul style="margin:0 0 14px;padding-left:20px;font-family:${SANS};font-size:15px;line-height:1.7;color:${C.text}">
        <li>Add your pets and keep their details in one place</li>
        <li>Identify your cat's or dog's breed from a photo</li>
        <li>Read breed health profiles and the health guide</li>
        <li>Create a diet plan and find vets near you</li>
      </ul>` +
      button(url, `Open ${APP}`) +
      small('We have also sent you a separate email to confirm your email address.'),
  });
  const text = `Welcome, ${firstName(name)}!

Thank you for joining ${APP}. Your account is ready: add your pets, identify breeds from a photo,
read breed health profiles and the health guide, create a diet plan and find vets near you.

Open ${APP}: ${url}

We have also sent you a separate email to confirm your email address.`;
  return { subject, html, text };
}

/** Email-verification link (valid for 24 hours). */
export function verifyEmail({ name, url }) {
  const subject = `Confirm your email for ${APP}`;
  const html = layout({
    title: 'Confirm your email address',
    preheader: 'Tap the button to confirm your email. The link works for 24 hours.',
    body:
      paragraph(`Hi ${esc(firstName(name))}, please confirm that this is your email address for your ${APP} account.`) +
      button(url, 'Confirm my email') +
      small('This link works for <strong>24 hours</strong> and can be used once. If it has expired, sign in and choose <em>Resend link</em> on the reminder at the top of the page.') +
      small(`If the button does not work, copy this address into your browser:<br><a href="${esc(url)}" style="color:${C.accent};word-break:break-all">${esc(url)}</a>`) +
      small(`If you did not create a ${APP} account, you can ignore this email.`),
  });
  const text = `Hi ${firstName(name)},

Please confirm your email address for your ${APP} account by opening this link:
${url}

The link works for 24 hours and can be used once. If it has expired, sign in and choose
"Resend link" on the reminder at the top of the page.

If you did not create a ${APP} account, you can ignore this email.`;
  return { subject, html, text };
}

/** Format a date in the app's time zone, e.g. "Monday, 1 December 2026" and "7:30 pm". */
export function formatWhen(date, timeZone = env.APP_TIMEZONE) {
  const zoneLabel = timeZone === 'Asia/Karachi' ? 'Pakistan time' : timeZone;
  try {
    const day = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
    const time = new Intl.DateTimeFormat('en-GB', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
    return { day, time: `${time} (${zoneLabel})` };
  } catch {
    // Unknown time zone name in APP_TIMEZONE: fall back to UTC
    return formatWhen(date, 'UTC');
  }
}

/** "New sign-in" security alert. */
export function signInAlertEmail({ name, when, device }) {
  const { day, time } = formatWhen(when);
  const subject = `New sign-in to your ${APP} account`;
  const row = (label, value) => `<tr>
    <td style="padding:9px 12px;font-family:${SANS};font-size:13px;color:${C.muted};width:110px;border-bottom:1px solid ${C.border}">${label}</td>
    <td style="padding:9px 12px;font-family:${SANS};font-size:14px;color:${C.text};font-weight:600;border-bottom:1px solid ${C.border}">${esc(value)}</td></tr>`;
  const html = layout({
    title: 'New sign-in to your account',
    preheader: `${day}, ${time} · ${device}`,
    body:
      paragraph(`Hi ${esc(firstName(name))}, your ${APP} account was just signed in to.`) +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 20px;background:${C.accentSoft};border-radius:10px">
        ${row('Date', day)}${row('Time', time)}${row('Browser', device)}
      </table>` +
      paragraph('If this was you, there is nothing else to do.') +
      small(`If this was <strong>not</strong> you, someone may know your password. Please contact the ${APP} team straight away so your account can be secured.`),
  });
  const text = `Hi ${firstName(name)},

Your ${APP} account was just signed in to.

Date:    ${day}
Time:    ${time}
Browser: ${device}

If this was you, there is nothing else to do. If this was NOT you, someone may know your
password. Please contact the ${APP} team straight away so your account can be secured.`;
  return { subject, html, text };
}

/** Test email for `npm run email:test`. */
export function testEmail() {
  const subject = `${APP}: test email`;
  const html = layout({
    title: 'Email is working',
    preheader: 'Your Gmail settings are correct.',
    body: paragraph(`This test email was sent by <code>npm run email:test</code>. Your SMTP settings are correct, so ${APP} can now send welcome, verification and sign-in emails.`),
  });
  const text = `Email is working. This test email was sent by "npm run email:test". Your SMTP settings are correct, so ${APP} can now send welcome, verification and sign-in emails.`;
  return { subject, html, text };
}
