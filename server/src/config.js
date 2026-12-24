import { createMailer, printEmail } from './email.js';

const MIN_SECRET_LENGTH = 32;

function required(name) {
  const value = process.env[name];
  if (!value)
    throw new Error(`${name} is missing. Copy .env.example to .env and fill it in.`);
  return value;
}

// Resend can only reach other people from a verified domain, so on the live site emails
// stay off until EMAIL_FROM is set. Nobody gets asked to confirm an email that never came.
function chooseMailer(isProduction) {
  const { RESEND_API_KEY: apiKey, EMAIL_FROM: from } = process.env;
  if (apiKey && from) return createMailer({ apiKey, from });
  return isProduction ? null : printEmail;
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
