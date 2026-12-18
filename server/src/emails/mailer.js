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

export const emailsEnabled = () => Boolean(transporter);

export const emailStatus = () => ({
  enabled: emailsEnabled(),
  from: transporter ? config.from : '',
  host: config.host,
  notifyEmail: config.notify,
});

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

export function queueEmail(email) {
  Promise.resolve(email)
    .then((message) => (message ? sendEmail(message) : null))
    .catch((error) => console.error(`⚠️  An email couldn’t be sent: ${error.message}`));
}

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