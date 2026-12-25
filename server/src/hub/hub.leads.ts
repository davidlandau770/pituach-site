import express, { Request, Response } from "express";
import writeXlsxFile from "write-excel-file/node";
import { listSites, sitesOfClient } from "../contact/config/sites";
import { CustomError } from "../utils/handleError";
import { cleanText, isUuid } from "../utils/text";
import { Entrance, isOwner, login, requireSession, sendCode } from "./hub.auth";
import { Lead, listLeads, setLeadDone } from "./hub.dal";

/**
 * The clients' page (/leads in the site): a client sees the contact forms that were sent from their own site, marks
 * them as handled and downloads them. Chats are not shown here. The inbox's owner may enter too, and sees every site.
 */

const router = express.Router();
const PAGE = 50;
const MAX_EXPORT = 20_000;

const allowedSites = (email: string) => (isOwner(email) ? listSites() : sitesOfClient(email));

const leads: Entrance = { name: "פניות מהאתר", mayEnter: (email) => allowedSites(email).length > 0 };

router.post("/auth/code", sendCode(leads));
router.post("/auth/login", login(leads));

router.use(requireSession(leads));

/** The sites to look in: always out of those this address may see, whatever was asked */
const askedSites = (req: Request, res: Response) => {
  const site = cleanText(req.query.site, 100);
  return allowedSites(res.locals.email).filter(({ id }) => !site || id === site);
};

const askedLeads = (req: Request, res: Response, limit: number) => {
  const { status, q } = req.query;
  return listLeads(
    askedSites(req, res).map(({ id }) => id),
    { done: status === "done" ? true : status === "all" ? null : false, search: cleanText(q, 100), limit },
  );
};

router.get("/me", (_req, res) => {
  res.json({ email: res.locals.email, sites: allowedSites(res.locals.email) });
});

router.get("/", async (req, res) => {
  const size = Math.min(Math.max(Math.floor(Number(req.query.limit)) || PAGE, 1), 1000);
  const rows = await askedLeads(req, res, size + 1);
  res.json({ leads: rows.slice(0, size), more: rows.length > size });
});

router.post("/:id/done", async (req, res) => {
  const { id } = req.params;
  const sites = allowedSites(res.locals.email).map((site) => site.id);
  if (!isUuid(id) || !(await setLeadDone(sites, id, req.body?.done === true))) {
    throw new CustomError("הפנייה לא נמצאה", 404, "HUB");
  }
  res.json({ ok: true });
});

const israelTime = new Intl.DateTimeFormat("he-IL", {
  timeZone: "Asia/Jerusalem",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** An Excel date has no time zone, so it is given Israel's clock as if it were UTC */
const excelDate = (date: Date) => {
  const part = Object.fromEntries(israelTime.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
  return new Date(Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute));
};

// Characters that may not appear in the file at all, and would make Excel refuse to open it
const forExcel = (text: string) => text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").toWellFormed();

const EXPORT_COLUMNS: { title: string; width: number; value: (lead: Lead, siteName: string) => string | Date | null }[] = [
  { title: "תאריך", width: 17, value: (lead) => excelDate(lead.createdAt) },
  { title: "אתר", width: 18, value: (_lead, siteName) => siteName },
  { title: "שם", width: 20, value: (lead) => lead.name },
  { title: "טלפון", width: 15, value: (lead) => lead.phone },
  { title: "מייל", width: 28, value: (lead) => lead.email },
  { title: "הודעה", width: 70, value: (lead) => lead.body },
  { title: "טופל", width: 8, value: (lead) => (lead.done ? "כן" : "לא") },
  { title: "נענה במייל", width: 17, value: (lead) => lead.answeredAt && excelDate(lead.answeredAt) },
];

router.get("/export", async (req, res) => {
  const names = new Map(listSites().map(({ id, name }) => [id, name]));
  const rows = await askedLeads(req, res, MAX_EXPORT);
  const file = await writeXlsxFile(
    [
      EXPORT_COLUMNS.map(({ title }) => ({ value: title, fontWeight: "bold" as const })),
      ...rows.map((lead) =>
        EXPORT_COLUMNS.map(({ value }) => {
          const cell = value(lead, names.get(lead.siteId) ?? lead.siteId);
          if (cell instanceof Date) return { value: cell, type: Date, format: "dd/mm/yyyy hh:mm", alignVertical: "top" as const };
          // Text, also for phones: as a number they would lose the first 0, and "=..." must not become a formula
          return cell ? { value: forExcel(cell), type: String, wrap: true, alignVertical: "top" as const } : null;
        }),
      ),
    ],
    { columns: EXPORT_COLUMNS.map(({ width }) => ({ width })), stickyRowsCount: 1, rightToLeft: true, sheet: "פניות" },
  ).toBuffer();
  res.attachment("leads.xlsx").send(file);
});

export default router;
