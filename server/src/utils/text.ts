import { createHash, timingSafeEqual } from "crypto";

export const escapeHtml = (str: string) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const nl2br = (str: string) => escapeHtml(str).replace(/\r?\n/g, "<br />");

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export const sameSecret = (a: string, b: string) =>
  timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));

/** Trimmed text of at most `max` characters, or "" for anything else. Postgres cannot store NUL. */
export const cleanText = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\0/g, "").trim().slice(0, max) : "";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
