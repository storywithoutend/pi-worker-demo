import type { Env } from './env.js';

const RESEND_API_BASE = 'https://api.resend.com/emails';

interface ResendResponse {
  id?: string;
  error?: string;
}

interface EmailResult {
  sent: boolean;
  id?: string;
}

/**
 * Send the summary HTML as an email via Resend.
 *
 * @param env - Worker env with RESEND_API_KEY and TARGET_EMAIL
 * @param summaryHtml - The HTML content of the email
 * @returns Result indicating whether the email was sent successfully
 */
export async function sendSummaryEmail(
  env: Env,
  summaryHtml: string,
): Promise<EmailResult> {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  try {
    const response = await fetch(RESEND_API_BASE, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Daily YouTube Summary <onboarding@resend.dev>',
        to: env.TARGET_EMAIL,
        subject: `Your Daily YouTube Summary — ${today}`,
        html: summaryHtml,
      }),
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as ResendResponse;
      console.error(
        `[email] Resend API error: ${response.status}`,
        body.error ?? '',
      );
      return { sent: false };
    }

    const data = (await response.json()) as ResendResponse;
    return { sent: true, id: data.id };
  } catch (e) {
    console.error('[email] Network error sending email:', e);
    return { sent: false };
  }
}
