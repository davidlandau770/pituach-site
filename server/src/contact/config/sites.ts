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
 *     "clientEmails": ["<optional, who may see this site's messages in the clients' page>"],
 *     "sheetTab": "<optional tab for this site only>",
 *     "apiKey": "<optional secret; when set, every request must send it>",
 *     "chatReplyUrl": "<optional, a site with its own chat: where the hub sends answers>",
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
  // Who may see this site's contact forms at /leads (src/hub/hub.leads.ts). Nobody, unless listed.
  clientEmails?: string[];
  sheetId?: string;
  sheetTab?: string;
  // A site whose own server calls the hub sends this in the x-contact-key
  // header. Only such requests may set their own email subject and body.
  apiKey?: string;
  // A site with its own chat sends its messages to the hub (src/hub) with
  // apiKey, and receives the answers at this address with the same key.
  chatReplyUrl?: string;
}

let sites: Record<string, ContactSite> = {};

try {
  sites = JSON.parse(CONTACT_SITES);
} catch (err) {
  console.error("CONTACT_SITES is not valid JSON", err);
}

export const getSite = (clientId: string): ContactSite | undefined =>
  Object.prototype.hasOwnProperty.call(sites, clientId) ? sites[clientId] : undefined;

export const listSites = () => Object.entries(sites).map(([id, { name }]) => ({ id, name }));

/** The sites whose clients' page this address may see */
export const sitesOfClient = (email: string) =>
  Object.entries(sites)
    .filter(([, { clientEmails }]) =>
      [clientEmails ?? []].flat().some((allowed) => typeof allowed === "string" && allowed.trim().toLowerCase() === email),
    )
    .map(([id, { name }]) => ({ id, name }));

export const siteCount = () => Object.keys(sites).length;
