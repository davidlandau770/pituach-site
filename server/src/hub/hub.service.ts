import { ContactSite, getSite } from "../contact/config/sites";
import { sendEmail } from "../integrations/resend";
import { CustomError } from "../utils/handleError";
import { cleanText, escapeHtml, isUuid, nl2br, sameSecret } from "../utils/text";
import {
  addForm,
  Conversation,
  deliveryOf,
  finishReply,
  forgetChats,
  getConversation,
  getMessages,
  IncomingMessage,
  Person,
  startReply,
  syncChat,
} from "./hub.dal";
import { notifyMessage, notifyRead } from "./hub.notify";

export const MAX_REPLY = 2000;
const MAX_SYNC = 50;

/** The site a request comes from, by its key */
const callingSite = (key: string | undefined, payload: any) => {
  const siteId = cleanText(payload?.siteId, 100);
  const site = getSite(siteId);
  if (!site?.apiKey || !key || !sameSecret(key, site.apiKey)) throw new CustomError("אין הרשאה", 403, "HUB");
  return siteId;
};

/** A customer of a site deleted their account there: their chats are deleted here too */
export const forgetCustomer = async (key: string | undefined, payload: any) => {
  const siteId = callingSite(key, payload);
  const ids: unknown = payload.conversationIds;
  if (!Array.isArray(ids) || ids.length > 1000 || !ids.every((id) => typeof id === "string")) {
    throw new CustomError("invalid_request", 400, "HUB");
  }
  return forgetChats(siteId, ids, cleanText(payload.email, 200));
};

/** A contact form of one of the sites (src/contact) */
export const receiveForm = async (siteId: string, person: Omit<Person, "details">, body: string) => {
  const arrived = await addForm(siteId, person, body);
  notifyMessage({ ...arrived, siteId, name: person.name, canReply: !replyProblem({ siteId, channel: "form" }) });
};

/** Messages of a site's own chat, sent by that site's server with its key */
export const receiveChat = async (key: string | undefined, payload: any) => {
  const siteId = callingSite(key, payload);

  const conversation = payload.conversation ?? {};
  const externalId = cleanText(conversation.id, 200);
  const list: unknown = payload.messages;
  if (!externalId || !Array.isArray(list) || !list.length || list.length > MAX_SYNC) {
    throw new CustomError("invalid_request", 400, "HUB");
  }
  const messages = list.map((raw: any): IncomingMessage => {
    const createdAt = new Date(raw?.createdAt);
    const body = cleanText(raw?.body, 10_000);
    if (!isUuid(raw?.id) || !body || Number.isNaN(createdAt.getTime())) throw new CustomError("invalid_request", 400, "HUB");
    // A site whose clock runs ahead must not keep its conversation at the top
    const now = new Date();
    return {
      id: raw.id,
      body,
      fromOwner: raw.fromOwner === true,
      closes: raw.closes === true,
      received: raw.fromOwner === true && (raw.received === true || raw.seen === true),
      seen: raw.fromOwner === true && raw.seen === true,
      createdAt: createdAt > now ? now : createdAt,
    };
  });
  const name = cleanText(conversation.name, 200);
  const { conversationId, waiting, readAt } = await syncChat(
    siteId,
    externalId,
    {
      name,
      email: cleanText(conversation.email, 200),
      phone: cleanText(conversation.phone, 50),
      details: cleanText(conversation.details, 500),
    },
    messages,
  );
  if (readAt) notifyRead(conversationId, readAt);
  const last = waiting.at(-1);
  if (last) {
    const body = waiting.map((message) => message.body).join("\n");
    notifyMessage({ ...last, body, siteId, name, canReply: !replyProblem({ siteId, channel: "chat" }) });
  }
};

/** Whether an answer has a way to reach the customer, and if not, why */
export const replyProblem = (conversation: Pick<Conversation, "siteId" | "channel">): string | null => {
  const site = getSite(conversation.siteId);
  if (!site) return "האתר הזה כבר לא מוגדר במרכז הפניות";
  if (conversation.channel === "chat" && (!site.chatReplyUrl || !site.apiKey)) return "לא הוגדרה כתובת למענה בצ'אט של האתר הזה";
  return null;
};

const replyByEmail = async (site: ContactSite, conversation: Conversation, id: string, body: string) => {
  const [first] = await getMessages(conversation.id);
  await sendEmail({
    to: conversation.email,
    replyTo: site.ownerEmail,
    fromName: site.name,
    subject: `תשובה לפנייתך ל${site.name}`,
    idempotencyKey: id,
    html: `
      <div dir="rtl" style="font-family: sans-serif; line-height: 1.6; text-align: right;">
        <p>היי ${escapeHtml(conversation.name)},</p>
        <p>${nl2br(body)}</p>
        <p>בברכה,<br /><strong>${escapeHtml(site.name)}</strong></p>
        <div style="color: #777; font-size: 13px; padding-right: 10px; border-right: 4px solid #ddd; margin-top: 20px;">
          הפנייה שלך:<br />${nl2br(first?.body ?? "")}
        </div>
      </div>
    `,
  });
};

const replyInChat = async (site: ContactSite, conversation: Conversation, id: string, body: string) => {
  const res = await fetch(site.chatReplyUrl!, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-contact-key": site.apiKey! },
    body: JSON.stringify({ conversationId: conversation.externalId, messageId: id, body }),
    // Following a redirect would hand the site's key to another address
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`the site answered ${res.status}`);
};

/**
 * `id` is chosen by the page or the app, so sending the same answer again never reaches the customer twice.
 * Returns whether it reached the customer's side.
 */
export const reply = async (conversationId: string, id: unknown, rawBody: unknown) => {
  const body = cleanText(rawBody, MAX_REPLY + 1);
  if (!isUuid(id) || !body) throw new CustomError("אי אפשר לשלוח תשובה ריקה", 400, "HUB");
  if (body.length > MAX_REPLY) throw new CustomError(`התשובה ארוכה מ-${MAX_REPLY} תווים`, 400, "HUB");
  const conversation = await getConversation(conversationId);
  if (!conversation) throw new CustomError("השיחה לא נמצאה", 404, "HUB");
  const problem = replyProblem(conversation);
  if (problem) throw new CustomError(problem, 409, "HUB");
  if (!(await startReply(conversationId, id, body))) return (await deliveryOf(id)) ?? "failed";

  const site = getSite(conversation.siteId)!;
  try {
    await (conversation.channel === "chat" ? replyInChat : replyByEmail)(site, conversation, id, body);
    await finishReply(id, "sent");
    return "sent";
  } catch (err) {
    console.error("HUB", `reply to ${conversation.siteId} failed: ${(err as Error).message}`);
    await finishReply(id, "failed");
    return (await deliveryOf(id)) ?? "failed";
  }
};
