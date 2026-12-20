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

const googleFetch = async (url: string, body: unknown) => {
  const token = await getAccessToken();
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  return { ok: res.ok, status: res.status, message: json.error?.message || "" };
};

const appendRows = (spreadsheetId: string, tab: string, rows: string[][]) => {
  const range = encodeURIComponent(`'${tab.replace(/'/g, "''")}'!A1`);
  // RAW, not USER_ENTERED: a message that starts with "=" stays text, never a formula.
  const url = `${API}/${spreadsheetId}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  return googleFetch(url, { values: rows });
};

/**
 * Appends one row to the given tab. If the tab does not exist yet it is
 * created with the header row first.
 */
export const appendRow = async (
  spreadsheetId: string,
  tab: string,
  header: string[],
  row: string[],
): Promise<void> => {
  let result = await appendRows(spreadsheetId, tab, [row]);

  if (!result.ok && result.status === 400 && /Unable to parse range/i.test(result.message)) {
    const created = await googleFetch(`${API}/${spreadsheetId}:batchUpdate`, {
      requests: [{ addSheet: { properties: { title: tab, rightToLeft: true, gridProperties: { frozenRowCount: 1 } } } }],
    });
    if (!created.ok) {
      throw new Error(`Could not create tab "${tab}" (${created.status}): ${created.message}`);
    }
    result = await appendRows(spreadsheetId, tab, [header, row]);
  }

  if (!result.ok) {
    throw new Error(`Sheets append failed (${result.status}): ${result.message}`);
  }
};
