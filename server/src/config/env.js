try {
  process.loadEnvFile();
} catch {
  // No .env file — the hosting service provides the variables.
}

const PLACEHOLDER_SECRET = 'paste-your-long-random-secret-here';

function fail(message) {
  console.error(`\n❌ ${message}\n   Fix it in server/.env (see .env.example), then start the server again.\n`);
  process.exit(1);
}

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) fail(`${name} is missing.`);
  return value;
}

const jwtSecret = required('JWT_SECRET');
if (jwtSecret === PLACEHOLDER_SECRET || jwtSecret.length < 32) {
  fail('JWT_SECRET must be your own random secret of at least 32 characters.');
}

const optional = (name) => process.env[name]?.trim() ?? '';

const clientUrls = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean);

const smtpHost = optional('SMTP_HOST');
const smtpPort = Number(process.env.SMTP_PORT) || 587;
const smtpUser = optional('SMTP_USER');
const smtpPass = optional('SMTP_PASS');
const emailFrom = optional('EMAIL_FROM') || smtpUser;
const notifyEmail = optional('NOTIFY_EMAIL');
if (smtpHost && smtpUser && !smtpPass) fail('SMTP_PASS is missing (the password for SMTP_USER).');
if (smtpHost && !emailFrom) fail('EMAIL_FROM is missing (the address your emails are sent from).');

export const env = {
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGODB_URI'),
  jwtSecret,
  clientUrls,
  siteUrl: clientUrls[0],
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  orderRateLimit: Number(process.env.ORDER_RATE_LIMIT) || 30,
  formRateLimit: Number(process.env.FORM_RATE_LIMIT) || 10,
  stripe: {
    secretKey: required('STRIPE_SECRET_KEY'),
    webhookSecret: optional('STRIPE_WEBHOOK_SECRET'),
  },
  email: {
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    user: smtpUser,
    pass: smtpPass,
    from: emailFrom,
    notify: notifyEmail,
  },
};
