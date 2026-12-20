import { createHash, timingSafeEqual } from "crypto";
import { CustomError } from "../../utils/handleError";
import { getSite } from "../config/sites";
import {
  ContactRecord,
  saveToCentralSheet,
  saveToSiteSheet,
  hasSiteSheet,
  sendMail,
} from "../dal/contact.dal";

const escapeHtml = (str: string) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const nl2br = (str: string) => escapeHtml(str).replace(/\r?\n/g, "<br />");

// Same look as the existing sheets: 05/05/2026 14:06:06, Israel time.
const formatDate = (date: Date) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jerusalem",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}:${parts.second}`;
};

export interface TrustedOptions {
  key?: string;
  ownerSubject?: unknown;
  confirmation?: { subject?: unknown; html?: unknown };
}

const sameSecret = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

const text = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined;

const logFailure = (what: string, result: PromiseSettledResult<unknown>) => {
  if (result.status === "rejected") {
    const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
    console.log("CONTACT", `${what} failed: ${reason}`, "redBright");
  }
};

export const sendContactEmailService = async (
  name: string,
  email: string,
  message: string,
  clientId: string,
  phone = "",
  options: TrustedOptions = {},
): Promise<void> => {
  // 1. Validation
  const site = getSite(clientId);
  if (!site) {
    console.log("CONTACT", `unknown clientId: ${clientId.slice(0, 40)}`, "redBright");
    throw new CustomError("האתר לא מוגדר לקבלת פניות", 403, "CONTACT");
  }

  // A site with a key accepts requests only from its own server.
  const trusted = Boolean(site.apiKey && options.key && sameSecret(options.key, site.apiKey));
  if (site.apiKey && !trusted) {
    console.log("CONTACT", `bad or missing key for ${clientId}`, "redBright");
    throw new CustomError("אין הרשאה", 403, "CONTACT");
  }
  const ownerSubject = trusted ? text(options.ownerSubject, 200) : undefined;
  const customSubject = trusted ? text(options.confirmation?.subject, 200) : undefined;
  const customHtml = trusted ? text(options.confirmation?.html, 50_000) : undefined;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const safeEmail = email.toLowerCase().trim();
  if (!emailRegex.test(safeEmail) || safeEmail.length > 200) {
    throw new CustomError("כתובת אימייל לא תקינה", 400, "VALIDATION");
  }

  const safeName = name.trim();
  const safeMessage = message.trim();

  if (safeMessage.length < 5) {
    throw new CustomError("ההודעה קצרה מדי", 400, "VALIDATION");
  }

  const safePhone = phone.trim();
  if (safePhone && !/^[0-9+\-\s()]{3,20}$/.test(safePhone)) {
    throw new CustomError("מספר טלפון לא תקין", 400, "VALIDATION");
  }

  if (safeName.length > 100 || safeMessage.length > 5000) {
    throw new CustomError("ההודעה ארוכה מדי", 400, "VALIDATION");
  }

  const record: ContactRecord = {
    receivedAt: formatDate(new Date()),
    name: safeName,
    email: safeEmail,
    phone: safePhone,
    message: safeMessage,
  };

  // 2. Save the message and tell the site owner, all at once.
  const [central, siteSheet, owner] = await Promise.allSettled([
    saveToCentralSheet(clientId, site, record),
    saveToSiteSheet(clientId, site, record),
    sendMail({
      to: site.ownerEmail,
      replyTo: safeEmail,
      fromName: site.name,
      subject: ownerSubject || `פנייה חדשה מ${site.name}: ${safeName}`,
      html: `
        <div dir="rtl" style="font-family: sans-serif; line-height: 1.6; text-align: right;">
          <h2 style="color: #333;">פנייה חדשה מהאתר ${escapeHtml(site.name)}</h2>
          <p><strong>שם:</strong> ${escapeHtml(safeName)}<br />
          <strong>אימייל:</strong> ${escapeHtml(safeEmail)}<br />
          ${safePhone ? `<strong>טלפון:</strong> ${escapeHtml(safePhone)}<br />` : ""}
          <strong>תאריך:</strong> ${escapeHtml(record.receivedAt)}</p>
          <div style="background: #f9f9f9; padding: 10px; border-right: 4px solid #ddd; margin: 15px 0;">
            ${nl2br(safeMessage)}
          </div>
          <p style="color: #777; font-size: 13px;">אפשר להשיב למייל הזה כדי לענות ישירות לפונה.</p>
        </div>
      `,
    }),
  ]);

  logFailure("central sheet", central);
  logFailure("site sheet", siteSheet);
  logFailure("owner email", owner);

  // The message counts as received if it was saved somewhere or reached the owner.
  const received =
    central.status === "fulfilled" ||
    (hasSiteSheet(site) && siteSheet.status === "fulfilled") ||
    owner.status === "fulfilled";

  if (!received) {
    throw new CustomError("לא הצלחנו לשלוח את ההודעה, נסו שוב או פנו אלינו בוואטסאפ", 502, "CONTACT");
  }

  // 3. Thank the person who wrote. A failure here does not fail the request.
  try {
    await sendMail({
      to: safeEmail,
      replyTo: site.ownerEmail,
      fromName: site.name,
      subject: customSubject || `תודה על פנייתך ל${site.name}`,
      html: customHtml || `
        <div dir="rtl" style="font-family: sans-serif; line-height: 1.6; text-align: right;">
          <h2 style="color: #333;">היי ${escapeHtml(safeName)},</h2>
          <p>תודה שפנית אלינו. קיבלנו את הודעתך ונחזור אליך בהקדם.</p>
          <div style="background: #f9f9f9; padding: 10px; border-right: 4px solid #ddd; margin: 15px 0;">
            <p style="margin: 0; font-style: italic;">${nl2br(safeMessage)}</p>
          </div>
          <p>בברכה,<br /><strong>${escapeHtml(site.name)}</strong></p>
          <a href="${escapeHtml(site.url)}">${escapeHtml(site.url.replace(/^https?:\/\//, ""))}</a>
        </div>
      `,
    });
  } catch (err) {
    console.log("CONTACT", `confirmation email failed: ${(err as Error).message}`, "redBright");
  }
};
