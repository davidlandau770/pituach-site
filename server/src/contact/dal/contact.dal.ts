import { CENTRAL_SHEET_ID, CENTRAL_SHEET_TAB } from "../../helpers/environments";
import { appendRecord } from "../../integrations/googleSheets";
import { sendEmail, EmailInput } from "../../integrations/resend";
import { ContactSite } from "../config/sites";
import { receiveForm } from "../../hub/hub.service";
import { databaseReady } from "../../integrations/postgres";

export interface ContactRecord {
  receivedAt: string;
  name: string;
  email: string;
  phone: string;
  message: string;
}

// Header names each field is written under, matched without case, spaces or ":".
const ALIASES: Record<string, string[]> = {
  clientId: ["Client ID", "clientId", "מזהה אתר"],
  site: ["אתר", "שם האתר", "site"],
  name: ["שם", "name"],
  email: ["אימייל", "מייל", "email", "דואר אלקטרוני"],
  phone: ["טלפון", "פלאפון", "נייד", "phone"],
  message: ["הודעה", "message"],
  date: ["תאריך", "זמן", "date", "time"],
};

const CENTRAL_HEADER = ["Client ID", "שם", "אימייל", "טלפון", "הודעה", "תאריך"];
const SITE_HEADER = ["שם", "אימייל", "טלפון", "הודעה", "תאריך"];
const DEFAULT_SITE_TAB = "פניות";

const toFields = (clientId: string, site: ContactSite, r: ContactRecord) => ({
  clientId,
  site: site.name,
  name: r.name,
  email: r.email,
  phone: r.phone,
  message: r.message,
  date: r.receivedAt,
});

export const saveToCentralSheet = (clientId: string, site: ContactSite, r: ContactRecord) => {
  if (!CENTRAL_SHEET_ID) return Promise.reject(new Error("CENTRAL_SHEET_ID is not set"));
  return appendRecord(CENTRAL_SHEET_ID, CENTRAL_SHEET_TAB, toFields(clientId, site, r), ALIASES, CENTRAL_HEADER);
};

/** The site's own tab: in its own spreadsheet (sheetId) or in the central one (sheetTab only). */
export const hasSiteSheet = (site: ContactSite) => Boolean(site.sheetId || site.sheetTab);

export const saveToSiteSheet = (clientId: string, site: ContactSite, r: ContactRecord) => {
  if (!hasSiteSheet(site)) return Promise.resolve();
  const spreadsheetId = site.sheetId || CENTRAL_SHEET_ID;
  if (!spreadsheetId) return Promise.reject(new Error("CENTRAL_SHEET_ID is not set"));
  return appendRecord(
    spreadsheetId,
    site.sheetTab || DEFAULT_SITE_TAB,
    toFields(clientId, site, r),
    ALIASES,
    SITE_HEADER,
  );
};

/** The contact hub's own database, where the message is answered (src/hub). */
export const hasHub = databaseReady;

export const saveToHub = (clientId: string, r: ContactRecord) =>
  hasHub() ? receiveForm(clientId, r, r.message) : Promise.resolve();

export const sendMail = (input: EmailInput) => sendEmail(input);
