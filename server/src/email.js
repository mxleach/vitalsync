const RESEND_URL = 'https://api.resend.com/emails';
const TIMEOUT_MS = 10_000;

// Render's free plan blocks the usual email ports, so this goes through Resend's web API.
export function createMailer({ apiKey, from }) {
  return async function sendEmail({ to, subject, text }) {
    const res = await fetch(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok)
      throw new Error(`Resend refused the email (${res.status}): ${await res.text()}`);
  };
}

// Without an API key on your own computer, the email shows up in the terminal instead.
export async function printEmail({ to, subject, text }) {
  console.log(`\n--- Email to ${to}: ${subject} ---\n${text}\n---\n`);
}

export function confirmationEmail({ name, link }) {
  return {
    subject: 'Confirm your email for VitalSync',
    text: [
      `Hi${name ? ` ${name}` : ''},`,
      'Open this link to confirm your email address:',
      link,
      'It works for 24 hours. If you didn’t sign up for VitalSync, you can ignore this.',
    ].join('\n\n'),
  };
}
