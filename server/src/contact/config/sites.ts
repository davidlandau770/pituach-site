import { CONTACT_SITES } from "../../helpers/environments";

/**
 * The sites whose contact forms this server accepts.
 * Set in the CONTACT_SITES env var as JSON, keyed by the site's clientId:
 *
 * {
 *   "<clientId>": {
 *     "name": "פיתוח 770",
 *     "url": "https://pituach770.com",
 *     "ownerEmail": "owner@example.com",
 *     "sheetTab": "<optional tab for this site only>",
 *     "apiKey": "<optional secret; when set, every request must send it>",
 *     "sheetId": "<optional spreadsheet for that tab, default: the central one>"
 *   }
 * }
 *
 * Remember to add each site's origin to CORS_WHITE_LIST as well.
 */
export interface ContactSite {
  name: string;
  url: string;
  ownerEmail: string;
  sheetId?: string;
  sheetTab?: string;
  // A site whose own server calls the hub sends this in the x-contact-key
  // header. Only such requests may set their own email subject and body.
  apiKey?: string;
}

let sites: Record<string, ContactSite> = {};

try {
  sites = JSON.parse(CONTACT_SITES);
} catch (err) {
  console.error("CONTACT_SITES is not valid JSON", err);
}

export const getSite = (clientId: string): ContactSite | undefined =>
  Object.prototype.hasOwnProperty.call(sites, clientId) ? sites[clientId] : undefined;

export const siteCount = () => Object.keys(sites).length;
