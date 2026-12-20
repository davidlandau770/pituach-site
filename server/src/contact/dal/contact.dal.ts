import { CENTRAL_SHEET_ID } from "../../helpers/environments";
import { appendRow } from "../../integrations/googleSheets";
import { sendEmail, EmailInput } from "../../integrations/resend";
import { ContactSite } from "../config/sites";

export interface ContactRecord {
  receivedAt: string;
  name: string;
  email: string;
  message: string;
}

const CENTRAL_TAB = "כל הפניות";
const CENTRAL_HEADER = ["תאריך", "אתר", "שם", "אימייל", "הודעה"];
const SITE_TAB = "פניות";
const SITE_HEADER = ["תאריך", "שם", "אימייל", "הודעה"];

export const saveToCentralSheet = (site: ContactSite, r: ContactRecord) => {
  if (!CENTRAL_SHEET_ID) return Promise.reject(new Error("CENTRAL_SHEET_ID is not set"));
  return appendRow(CENTRAL_SHEET_ID, CENTRAL_TAB, CENTRAL_HEADER, [
    r.receivedAt,
    site.name,
    r.name,
    r.email,
    r.message,
  ]);
};

export const saveToSiteSheet = (site: ContactSite, r: ContactRecord) => {
  if (!site.sheetId) return Promise.resolve();
  return appendRow(site.sheetId, SITE_TAB, SITE_HEADER, [r.receivedAt, r.name, r.email, r.message]);
};

export const sendMail = (input: EmailInput) => sendEmail(input);
