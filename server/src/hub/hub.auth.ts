import { randomBytes, randomInt } from "crypto";
import { CookieOptions, NextFunction, Request, Response } from "express";
import { HUB_OWNER_EMAILS, IS_PRODUCTION, RESEND_API_KEY } from "../helpers/environments";
import { sendEmail } from "../integrations/resend";
import { CustomError } from "../utils/handleError";
import { cleanText, escapeHtml, sameSecret, sha256 } from "../utils/text";
import { addSession, CODE_MINUTES, deleteSession, getSession, renewSession, saveLoginCode, tryLoginCode, useLoginCode } from "./hub.dal";

/**
 * Sign in with a one-time code sent by email. The inbox is only for the addresses in HUB_OWNER_EMAILS, and the
 * clients' page for those listed in a site's clientEmails. A session says only whose it is: what that address may
 * see is checked on every request.
 */

export interface Entrance {
  name: string;
  mayEnter: (email: string) => boolean;
}

const COOKIE = "hub_session";
const SESSION_DAYS = 90;

// The page and this API share one address (a rewrite in client/vercel.json), so the cookie never crosses sites
const cookieOptions: CookieOptions = { httpOnly: true, secure: IS_PRODUCTION, sameSite: "strict", path: "/api/hub" };

const setCookie = (res: Response, token: string) =>
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * 864e5 });

const toEmail = (value: unknown) => cleanText(value, 200).toLowerCase();
export const isOwner = (email: string) => HUB_OWNER_EMAILS.includes(email);

export const inbox: Entrance = { name: "מרכז הפניות", mayEnter: isOwner };

const tokenOf = (req: Request) =>
  (req.headers.cookie ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);

export const sendCode = (entrance: Entrance) => async (req: Request, res: Response) => {
  const email = toEmail(req.body?.email);
  if (!email) throw new CustomError("צריך להזין כתובת מייל", 400, "HUB");
  if (entrance.mayEnter(email)) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    if (await saveLoginCode(email, sha256(code))) {
      if (!RESEND_API_KEY && !IS_PRODUCTION) {
        console.log("HUB", `login code: ${code}`);
      } else {
        await sendEmail({
          to: email,
          fromName: entrance.name,
          subject: `קוד הכניסה שלך: ${code}`,
          html: `<div dir="rtl" style="font-family: sans-serif; line-height: 1.6; text-align: right;">
            <p>קוד הכניסה ל${escapeHtml(entrance.name)}:</p>
            <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;" dir="ltr">${code}</p>
            <p>הקוד תקף ל-${CODE_MINUTES} דקות. אם לא ביקשת להיכנס, אפשר להתעלם מהמייל.</p>
          </div>`,
        });
      }
    }
  }
  // The same answer for every address, so nobody learns from it who may enter
  res.json({ ok: true });
};

export const login = (entrance: Entrance) => async (req: Request, res: Response) => {
  const email = toEmail(req.body?.email);
  const code = cleanText(req.body?.code, 20).replace(/\D/g, "");
  const refused = new CustomError("הקוד שגוי או שפג תוקפו", 401, "HUB");
  if (!entrance.mayEnter(email) || !code) throw refused;
  const saved = await tryLoginCode(email);
  if (!saved || !sameSecret(sha256(code), saved.codeHash) || !(await useLoginCode(saved.id))) throw refused;
  const token = randomBytes(32).toString("base64url");
  await addSession(sha256(token), email, SESSION_DAYS);
  setCookie(res, token);
  res.json({ email });
};

export const logout = async (req: Request, res: Response) => {
  const token = tokenOf(req);
  if (token) await deleteSession(sha256(token));
  res.clearCookie(COOKIE, cookieOptions);
  res.json({ ok: true });
};

export const requireSession = (entrance: Entrance) => async (req: Request, res: Response, next: NextFunction) => {
  const token = tokenOf(req);
  const hash = token ? sha256(token) : "";
  const session = token ? await getSession(hash, SESSION_DAYS) : undefined;
  // Checked on every request, so an address taken off the list is out at once
  if (!token || !session || !entrance.mayEnter(session.email)) throw new CustomError("צריך להיכנס מחדש", 401, "HUB");
  // As long as the inbox is in use the sign-in does not end, and with it the phone's notifications
  if (session.old) {
    await renewSession(hash, SESSION_DAYS);
    setCookie(res, token);
  }
  res.locals.email = session.email;
  res.locals.sessionHash = hash;
  next();
};
