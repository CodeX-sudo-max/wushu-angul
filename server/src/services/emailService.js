import { env } from '../config/env.js';

const sentMessagesLog = [];

/**
 * Vendor-independent email adapter (SOP 5e).
 * Feature modules call sendEmail(); swap provider to Resend in this single module when API key is added.
 */
export async function sendEmail({ to, subject, text, replyTo }) {
  const entry = {
    id: `mail-${Date.now()}`,
    provider: env.emailProvider,
    to,
    subject,
    text,
    replyTo: replyTo || undefined,
    sentAt: new Date().toISOString(),
  };

  sentMessagesLog.push(entry);
  if (sentMessagesLog.length > 100) {
    sentMessagesLog.shift();
  }

  if (env.nodeEnv !== 'test') {
    console.log(`[Email:${env.emailProvider}] -> ${to} | ${subject}`);
  }

  return { ok: true, id: entry.id, provider: env.emailProvider };
}

export function getRecentEmails() {
  return [...sentMessagesLog];
}
