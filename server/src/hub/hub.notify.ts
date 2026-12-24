import { listSites } from "../contact/config/sites";
import { HUB_OWNER_EMAILS } from "../helpers/environments";
import { pushReady, pushToPhone } from "../integrations/fcm";
import { devicesToNotify, forgetDevice } from "./hub.dal";

/**
 * Notifications to the owner's phones. They never delay or fail what caused them: a message is already saved, and
 * waits in the inbox either way.
 */

/** Whole characters, up to this many bytes: a push may carry 4096 in all */
const cut = (text: string, maxBytes: number) => {
  if (Buffer.byteLength(text) <= maxBytes) return text;
  let out = "";
  let size = 0;
  for (const char of text) {
    size += Buffer.byteLength(char);
    if (size > maxBytes) break;
    out += char;
  }
  return `${out}…`;
};

const push = async (siteId: string | null, data: Record<string, string>, urgent: boolean) => {
  if (!pushReady()) return;
  const tokens = await devicesToNotify(siteId, HUB_OWNER_EMAILS);
  await Promise.all(
    tokens.map(async (token) => {
      try {
        if ((await pushToPhone(token, data, urgent)) === "gone") await forgetDevice(token);
      } catch (err) {
        console.error("HUB", `notification failed: ${(err as Error).message}`);
      }
    }),
  );
};

const inBackground = (work: Promise<void>) => {
  work.catch((err) => console.error("HUB", `notification failed: ${(err as Error).message}`));
};

export interface NewMessage {
  conversationId: string;
  siteId: string;
  name: string;
  messageId: string;
  body: string;
  createdAt: Date;
  canReply: boolean;
}

export const notifyMessage = (message: NewMessage) =>
  inBackground(
    push(
      message.siteId,
      {
        type: "message",
        conversationId: message.conversationId,
        messageId: message.messageId,
        site: cut(listSites().find((s) => s.id === message.siteId)?.name ?? message.siteId, 200),
        name: cut(message.name, 300),
        body: cut(message.body, 2400),
        at: String(message.createdAt.getTime()),
        canReply: String(message.canReply),
      },
      true,
    ),
  );

/** What was read or answered in one place leaves the other phones too: everything up to `readAt` */
export const notifyRead = (conversationId: string, readAt: Date) =>
  inBackground(push(null, { type: "read", conversationId, at: String(readAt.getTime()) }, false));

/** The "try it" button: only to the phone that asked */
export const sendTestNotification = (token: string) => pushToPhone(token, { type: "test" }, true);
