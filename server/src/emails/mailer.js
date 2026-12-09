/**
 * Sends emails through your SMTP account (settings in server/.env).
 * While SMTP_HOST is empty, nothing is sent: each email is shown in the server window instead,
 * with its link (e.g. the password reset link), so everything can be tried out locally.
 */
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { BRAND_NAME } from '../data/storeOptions.js';

const config = env.email;

const transporter = config.host
  ? nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user ? { user: config.user, pass: config.pass } : undefined,
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
    })
  : null;

/** True when emails are really sent (SMTP is set up). */
export const emailsEnabled = () => Boolean(transporter);

/** What Admin → Settings shows about emails. */
export const emailStatus = () => ({
  enabled: emailsEnabled(),
  from: transporter ? config.from : '',
  host: config.host,
  notifyEmail: config.notify,
});

/**
 * Sends one email made by src/emails/templates.js: { to, subject, html, text, link?, replyTo?, headers? }.
 * Resolves to true when it was sent, false when SMTP isn't set up (shown in the server window instead).
 * Throws when the mail server refuses it.
 */
export async function sendEmail({ to, subject, html, text, link, replyTo, headers }) {
  if (!transporter) {
    console.log(`📧 Email not sent (SMTP isn't set up) — to ${to}: “${subject}”${link ? `\n   Link: ${link}` : ''}`);
    return false;
  }
  await transporter.sendMail({
    from: { name: BRAND_NAME, address: config.from },
    to,
    subject,
    html,
    text,
    replyTo,
    headers,
  });
  return true;
}

/**
 * Sends in the background: the visitor doesn't wait for the mail server, and a failed email
 * never stops an order or a sign-up. Problems are written to the server window.
 * `email` may be a promise (templates are async).
 */
export function queueEmail(email) {
  Promise.resolve(email)
    .then((message) => (message ? sendEmail(message) : null))
    .catch((error) => console.error(`⚠️  An email couldn’t be sent: ${error.message}`));
}

/** Called once when the server starts: says whether emails are set up and checks the SMTP login. */
export async function checkEmailSetup() {
  if (!transporter) {
    console.log('📧 Emails are not set up yet — they are shown in this window instead (see SMTP_ in server/.env.example).');
    return;
  }
  try {
    await transporter.verify();
    console.log(`📧 Emails are sent from ${config.from} through ${config.host}`);
  } catch (error) {
    console.error(`⚠️  Couldn’t log in to the email server ${config.host}: ${error.message}`);
    console.error('   Check SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS in server/.env.');
  }
}