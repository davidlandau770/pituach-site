import { FCM_TEST_URL, FIREBASE_SERVICE_ACCOUNT_JSON } from "../helpers/environments";
import { googleAccount } from "./googleAuth";

/** Messages to the inbox's Android app (android/), through Firebase Cloud Messaging. */

const account = googleAccount(
  FIREBASE_SERVICE_ACCOUNT_JSON,
  "FIREBASE_SERVICE_ACCOUNT_JSON",
  "https://www.googleapis.com/auth/firebase.messaging",
);

export const pushReady = () => Boolean(FIREBASE_SERVICE_ACCOUNT_JSON || FCM_TEST_URL);

/**
 * Sends to one phone. Only data: the app itself builds the notification, with its reply field. `urgent` also wakes a
 * sleeping phone. Returns "gone" when the app is no longer on that phone, so its token should be forgotten.
 */
export const pushToPhone = async (token: string, data: Record<string, string>, urgent: boolean): Promise<"sent" | "gone"> => {
  const url = FCM_TEST_URL || `https://fcm.googleapis.com/v1/projects/${account.projectId()}/messages:send`;
  const send = async () =>
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(FCM_TEST_URL ? {} : { Authorization: `Bearer ${await account.accessToken()}` }),
      },
      body: JSON.stringify({ message: { token, data, android: { priority: urgent ? "HIGH" : "NORMAL" } } }),
      signal: AbortSignal.timeout(15_000),
    });

  let res = await send().catch(() => null);
  if (!res || res.status === 429 || res.status >= 500) {
    // Once more after a passing failure. If the first did arrive after all, the app shows the message only once.
    await new Promise((done) => setTimeout(done, 3_000));
    res = await send();
  }
  if (res.ok) return "sent";
  const answer = (await res.json().catch(() => ({}))) as {
    error?: { message?: string; details?: { errorCode?: string }[] };
  };
  if (answer.error?.details?.some((d) => d.errorCode === "UNREGISTERED")) return "gone";
  throw new Error(`FCM answered ${res.status}: ${answer.error?.message ?? ""}`);
};
