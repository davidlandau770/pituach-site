import { createSign } from "crypto";
import { GOOGLE_SERVICE_ACCOUNT_JSON } from "../helpers/environments";

/**
 * Minimal Google Sheets client that signs in as a service account.
 * No Apps Script and no extra packages: a signed JWT is exchanged for an
 * access token, then rows are appended through the Sheets REST API.
 * Each spreadsheet must be shared (as Editor) with the service account email.
 */

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://sheets.googleapis.com/v4/spreadsheets";

let cachedToken: { value: string; expiresAt: number } | null = null;
let pendingToken: Promise<string> | null = null;

const readServiceAccount = (): ServiceAccount => {
  if (!GOOGLE_SERVICE_ACCOUNT_JSON) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is not set");
  }
  const parsed = JSON.parse(GOOGLE_SERVICE_ACCOUNT_JSON) as ServiceAccount;
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is missing client_email or private_key");
  }
  // Keys pasted into env vars sometimes keep "\n" as two characters.
  return { ...parsed, private_key: parsed.private_key.replace(/\\n/g, "\n") };
};

const base64url = (input: string | Buffer) =>
  Buffer.from(input).toString("base64url");

const getAccessToken = async (): Promise<string> => {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }
  // Parallel appends share one sign-in.
  pendingToken ??= fetchAccessToken().finally(() => {
    pendingToken = null;
  });
  return pendingToken;
};

const fetchAccessToken = async (): Promise<string> => {
  const sa = readServiceAccount();
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }),
  );
  const signature = createSign("RSA-SHA256")
    .update(`${header}.${claims}`)
    .sign(sa.private_key);
  const assertion = `${header}.${claims}.${base64url(signature)}`;

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
    error?: string;
  };
  if (!res.ok || !json.access_token) {
    throw new Error(`Google sign-in failed (${res.status}): ${json.error_description || json.error || "no token"}`);
  }

  cachedToken = { value: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return cachedToken.value;
};

const googleFetch = async (url: string, body?: unknown) => {
  const token = await getAccessToken();
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string }; values?: string[][] };
  return { ok: res.ok, status: res.status, message: json.error?.message || "", values: json.values };
};

const quoteTab = (tab: string) => `'${tab.replace(/'/g, "''")}'`;
const isMissingTab = (r: { ok: boolean; status: number; message: string }) =>
  !r.ok && r.status === 400 && /Unable to parse range/i.test(r.message);

const appendRows = (spreadsheetId: string, tab: string, rows: string[][]) => {
  const range = encodeURIComponent(`${quoteTab(tab)}!A1`);
  // RAW, not USER_ENTERED: a message that starts with "=" stays text, never a formula.
  const url = `${API}/${spreadsheetId}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  return googleFetch(url, { values: rows });
};

/** Header text without punctuation, spaces or case: "מייל:" -> "מייל". */
const normalize = (header: string) => header.toLowerCase().replace(/[\s:_\-.]/g, "");

/**
 * Appends one record to the given tab, putting each value in the column whose
 * header names it (see `aliases`), so existing sheets keep their own column
 * order. Columns with an unknown header are left empty. A missing tab is
 * created, and an empty one gets `defaultHeader` first.
 */
export const appendRecord = async (
  spreadsheetId: string,
  tab: string,
  record: Record<string, string>,
  aliases: Record<string, string[]>,
  defaultHeader: string[],
): Promise<void> => {
  const headerRange = encodeURIComponent(`${quoteTab(tab)}!1:1`);
  const read = await googleFetch(`${API}/${spreadsheetId}/values/${headerRange}`);
  let header = read.values?.[0] ?? [];
  const rows: string[][] = [];

  if (isMissingTab(read)) {
    const created = await googleFetch(`${API}/${spreadsheetId}:batchUpdate`, {
      requests: [{ addSheet: { properties: { title: tab, rightToLeft: true, gridProperties: { frozenRowCount: 1 } } } }],
    });
    if (!created.ok) {
      throw new Error(`Could not create tab "${tab}" (${created.status}): ${created.message}`);
    }
  } else if (!read.ok) {
    throw new Error(`Could not read the header of "${tab}" (${read.status}): ${read.message}`);
  }

  if (header.every((cell) => !String(cell).trim())) {
    header = defaultHeader;
    rows.push(defaultHeader);
  }

  const fieldOf = new Map<string, string>();
  for (const [field, names] of Object.entries(aliases)) {
    for (const name of names) fieldOf.set(normalize(name), field);
  }
  const row = header.map((cell) => {
    const field = fieldOf.get(normalize(String(cell)));
    return field ? record[field] ?? "" : "";
  });
  if (row.every((value) => !value)) {
    throw new Error(`No column in "${tab}" matches a known header: ${header.join(", ")}`);
  }
  rows.push(row);

  const result = await appendRows(spreadsheetId, tab, rows);
  if (!result.ok) {
    throw new Error(`Sheets append failed (${result.status}): ${result.message}`);
  }
};
