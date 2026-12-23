import { MAIL_FROM_ADDRESS, RESEND_API_KEY } from "../helpers/environments";

/**
 * Sends one email through Resend (https://resend.com).
 * The from address must be on a domain verified in Resend.
 */

export interface EmailInput {
  to: string;
  subject: string;
  html: string;
  fromName: string;
  replyTo?: string;
  // Resend sends one email for a key, however many times it is asked (within a day).
  idempotencyKey?: string;
}

const safeDisplayName = (name: string) => name.replace(/["<>\r\n]/g, "").trim();

export const sendEmail = async ({ to, subject, html, fromName, replyTo, idempotencyKey }: EmailInput): Promise<void> => {
  if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");
  if (!MAIL_FROM_ADDRESS) throw new Error("MAIL_FROM_ADDRESS is not set");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: `"${safeDisplayName(fromName)}" <${MAIL_FROM_ADDRESS}>`,
      to: [to],
      subject,
      html,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });

  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(`Resend failed (${res.status}): ${json.message || res.statusText}`);
  }
};
