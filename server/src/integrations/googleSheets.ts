import { GOOGLE_SERVICE_ACCOUNT_JSON } from "../helpers/environments";
import { googleAccount } from "./googleAuth";

/**
 * Minimal Google Sheets client: rows are appended through the Sheets REST API, signed in as a service account.
 * Each spreadsheet must be shared (as Editor) with the service account email.
 */

const API = "https://sheets.googleapis.com/v4/spreadsheets";
const account = googleAccount(
  GOOGLE_SERVICE_ACCOUNT_JSON,
  "GOOGLE_SERVICE_ACCOUNT_JSON",
  "https://www.googleapis.com/auth/spreadsheets",
);

const googleFetch = async (url: string, body?: unknown) => {
  const token = await account.accessToken();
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
