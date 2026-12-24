import { createMailer, printEmail } from './email.js';

const MIN_SECRET_LENGTH = 32;

function required(name) {
  const value = process.env[name];
  if (!value)
    throw new Error(`${name} is missing. Copy .env.example to .env and fill it in.`);
  return value;
}

function chooseMailer(isProduction) {
  const apiKey = process.env.RESEND_API_KEY;
  // This test address only reaches the Resend account's own email.
  const from = process.env.EMAIL_FROM || 'VitalSync <onboarding@resend.dev>';
  if (apiKey) return createMailer({ apiKey, from });
  if (!isProduction) return printEmail;
  console.warn('RESEND_API_KEY is missing, so confirmation emails are off.');
  return null;
}

export function loadConfig() {
  const jwtSecret = required('JWT_SECRET');
  if (jwtSecret.length < MIN_SECRET_LENGTH)
    throw new Error(`JWT_SECRET needs at least ${MIN_SECRET_LENGTH} characters.`);
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    mongoUri: required('MONGODB_URI'),
    jwtSecret,
    port: Number(process.env.PORT ?? 3001),
    isProduction,
    // Where links in emails point. Render fills in RENDER_EXTERNAL_URL by itself.
    appUrl:
      process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173',
    sendEmail: chooseMailer(isProduction),
  };
}
