import express, { NextFunction, Request, Response } from "express";
import { listSites } from "../contact/config/sites";
import { pushReady } from "../integrations/fcm";
import { databaseReady } from "../integrations/postgres";
import { CustomError } from "../utils/handleError";
import { cleanText, isUuid } from "../utils/text";
import { inbox, login, logout, requireSession, sendCode } from "./hub.auth";
import {
  failStuckReplies,
  getConversation,
  getDevice,
  getMessages,
  listConversations,
  markRead,
  saveDevice,
  setDone,
  setMutedSites,
} from "./hub.dal";
import leadsRoutes from "./hub.leads";
import { notifyRead, sendTestNotification } from "./hub.notify";
import { forgetCustomer, MAX_REPLY, receiveChat, reply, replyProblem } from "./hub.service";

const router = express.Router();
const PAGE = 50;

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!databaseReady()) throw new CustomError("מרכז הפניות עוד לא הוגדר (חסר DATABASE_URL)", 503, "HUB");
  next();
});

// From the sites' own servers
router.post("/messages", async (req, res) => {
  await receiveChat(req.get("x-contact-key"), req.body);
  res.json({ ok: true });
});

router.post("/forget", async (req, res) => {
  res.json({ deleted: await forgetCustomer(req.get("x-contact-key"), req.body) });
});

router.post("/auth/code", sendCode(inbox));
router.post("/auth/login", login(inbox));
router.post("/auth/logout", logout);

// The clients' page, with its own sign in
router.use("/leads", leadsRoutes);

// Everything below is only for the signed-in owner
router.use(requireSession(inbox));

router.param("id", (_req, _res, next, id) => {
  next(isUuid(id) ? undefined : new CustomError("השיחה לא נמצאה", 404, "HUB"));
});

router.get("/me", (_req, res) => {
  res.json({ email: res.locals.email, sites: listSites(), maxReply: MAX_REPLY });
});

router.get("/conversations", async (req, res) => {
  const { status, site, q, limit } = req.query;
  const size = Math.min(Math.max(Number(limit) || PAGE, 1), 1000);
  const rows = await listConversations({
    done: status === "done" ? true : status === "all" ? null : false,
    siteId: cleanText(site, 100),
    search: cleanText(q, 100),
    limit: size + 1,
  });
  res.json({ conversations: rows.slice(0, size), more: rows.length > size });
});

router.get("/conversations/:id", async (req, res) => {
  await failStuckReplies();
  const conversation = await getConversation(req.params.id);
  if (!conversation) throw new CustomError("השיחה לא נמצאה", 404, "HUB");
  res.json({ conversation, messages: await getMessages(conversation.id), replyProblem: replyProblem(conversation) });
});

router.post("/conversations/:id/read", async (req, res) => {
  const readAt = isUuid(req.body?.lastMessageId) && (await markRead(req.params.id, req.body.lastMessageId));
  if (readAt) notifyRead(req.params.id, readAt);
  res.json({ ok: true });
});

router.post("/conversations/:id/reply", async (req, res) => {
  // An answer cut off by a restart may be tried again
  await failStuckReplies();
  res.json({ delivery: await reply(req.params.id, req.body?.id, req.body?.body) });
});

router.post("/conversations/:id/done", async (req, res) => {
  await setDone(req.params.id, req.body?.done === true);
  res.json({ ok: true });
});

// The Android app: it reports its phone here, and the page shows that phone's settings
router.post("/device", async (req, res) => {
  const token = cleanText(req.body?.token, 1000);
  if (!token) throw new CustomError("invalid_request", 400, "HUB");
  await saveDevice(res.locals.sessionHash, token, req.body?.allowed !== false);
  res.json({ ok: true });
});

router.get("/device", async (_req, res) => {
  const device = await getDevice(res.locals.sessionHash);
  res.json({ ready: pushReady(), device: device ? { allowed: device.allowed, muted: device.muted } : null });
});

router.post("/device/muted", async (req, res) => {
  const known = listSites().map((site) => site.id);
  const muted: unknown = req.body?.sites;
  if (!Array.isArray(muted)) throw new CustomError("invalid_request", 400, "HUB");
  await setMutedSites(res.locals.sessionHash, known.filter((id) => muted.includes(id)));
  res.json({ ok: true });
});

router.post("/device/test", async (_req, res) => {
  const device = await getDevice(res.locals.sessionHash);
  if (!device) throw new CustomError("הטלפון הזה עוד לא רשום לקבלת התראות", 409, "HUB");
  try {
    if ((await sendTestNotification(device.token)) === "sent") {
      res.json({ ok: true });
      return;
    }
  } catch (err) {
    console.error("HUB", `test notification failed: ${(err as Error).message}`);
  }
  throw new CustomError("ההתראה לא נשלחה", 502, "HUB");
});

// Database errors stay in the log: the answer does not show them
router.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);
  if (err instanceof CustomError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  console.error("HUB", err);
  res.status(500).json({ message: "משהו השתבש, נסו שוב" });
});

export default router;
