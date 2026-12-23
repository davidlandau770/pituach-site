import dotenv from "dotenv";
dotenv.config();

export const PORT = process.env.PORT || "9000";
export const CORS_WHITE_LIST = process.env.CORS_WHITE_LIST || "[]";

// Contact hub: one server receives the contact forms of every site.
// JSON map of clientId -> site, see src/contact/config/sites.ts.
export const CONTACT_SITES = process.env.CONTACT_SITES || "{}";
// Spreadsheet that collects the messages of all sites.
export const CENTRAL_SHEET_ID = process.env.CENTRAL_SHEET_ID || "";
// Tab in that spreadsheet; columns are matched by their header names.
export const CENTRAL_SHEET_TAB = process.env.CENTRAL_SHEET_TAB || "כל הפניות";
// The whole JSON key file of the Google service account.
export const GOOGLE_SERVICE_ACCOUNT_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON || "";
export const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
// Sender address on a domain verified in Resend, e.g. noreply@pituach770.com.
export const MAIL_FROM_ADDRESS = process.env.MAIL_FROM_ADDRESS || "";

// The contact hub's inbox (src/hub), at /inbox in the site.
export const IS_PRODUCTION = process.env.NODE_ENV === "production";
// Postgres. Empty: no inbox, the forms go to sheets and email only.
export const DATABASE_URL = process.env.DATABASE_URL || "";
// Who may sign in to the inbox, comma separated.
export const HUB_OWNER_EMAILS = (process.env.HUB_OWNER_EMAILS || "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);
