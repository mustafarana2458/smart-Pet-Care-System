/**
 * Sends one test email to check the Gmail settings in backend/.env:
 *   npm run email:test                    (sends to the SMTP_USER address itself)
 *   npm run email:test -- someone@x.com   (sends to another address)
 * The SMTP address and password are never printed; the recipient is shown masked.
 */
import { env } from '../src/config/env.js';
import { isEmailConfigured, sendMail } from '../src/services/email/mailer.js';
import { testEmail } from '../src/services/email/templates.js';

const mask = (addr) => addr.replace(/^(.)[^@]*(@.*)$/, '$1***$2');

if (!isEmailConfigured()) {
  console.log('\n  Email is off: set SMTP_USER and SMTP_PASS in backend/.env (see README, "Emails").\n');
  process.exit(1);
}

const to = process.argv[2] || env.SMTP_USER;
console.log(`\n  Sending a test email to ${mask(to)} through ${env.SMTP_HOST}:${env.SMTP_PORT}...`);
const result = await sendMail({ to, ...testEmail() });
if (result.sent) {
  console.log('  ✔ Sent. Check the inbox (and the Spam folder).\n');
} else {
  console.log(`  ✖ Not sent (${result.reason}). See the [email] message above.\n`);
  process.exit(1);
}
