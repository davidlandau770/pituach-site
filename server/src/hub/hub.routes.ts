import express, { NextFunction, Request, Response } from "express";
import { listSites } from "../contact/config/sites";
import { databaseReady } from "../integrations/postgres";
import { CustomError } from "../utils/handleError";
import { cleanText, isUuid } from "../utils/text";
import { login, logout, requireOwner, sendCode } from "./hub.auth";
import { failStuckReplies, getConversation, getMessages, listConversations, markRead, setDone } from "./hub.dal";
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

router.post("/auth/code", sendCode);
router.post("/auth/login", login);
router.post("/auth/logout", logout);

// Everything below is only for the signed-in owner
router.use(requireOwner);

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
  if (isUuid(req.body?.lastMessageId)) await markRead(req.params.id, req.body.lastMessageId);
  res.json({ ok: true });
});

router.post("/conversations/:id/reply", async (req, res) => {
  await reply(req.params.id, req.body?.id, req.body?.body);
  res.json({ ok: true });
});

router.post("/conversations/:id/done", async (req, res) => {
  await setDone(req.params.id, req.body?.done === true);
  res.json({ ok: true });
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
