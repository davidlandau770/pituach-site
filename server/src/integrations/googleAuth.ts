import { createSign } from "crypto";

/**
 * Signs in to Google as a service account, without extra packages: a signed JWT is exchanged for an access token,
 * which is kept until shortly before it expires.
 */
interface ServiceAccount {
  client_email: string;
  private_key: string;
  project_id?: string;
}

const TOKEN_URL = "https://oauth2.googleapis.com/token";

const base64url = (input: string | Buffer) => Buffer.from(input).toString("base64url");

/** `json` is the whole key file, `name` the env var it comes from (for the errors) */
export const googleAccount = (json: string, name: string, scope: string) => {
  let cached: { value: string; expiresAt: number } | null = null;
  let pending: Promise<string> | null = null;

  const read = (): ServiceAccount => {
    if (!json) throw new Error(`${name} is not set`);
    const parsed = JSON.parse(json) as ServiceAccount;
    if (!parsed.client_email || !parsed.private_key) throw new Error(`${name} is missing client_email or private_key`);
    // Keys pasted into env vars sometimes keep "\n" as two characters.
    return { ...parsed, private_key: parsed.private_key.replace(/\\n/g, "\n") };
  };

  const fetchToken = async (): Promise<string> => {
    const account = read();
    const now = Math.floor(Date.now() / 1000);
    const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const claims = base64url(JSON.stringify({ iss: account.client_email, scope, aud: TOKEN_URL, iat: now, exp: now + 3600 }));
    const signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(account.private_key);

    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${header}.${claims}.${base64url(signature)}`,
      }),
    });
    const answer = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      expires_in?: number;
      error_description?: string;
      error?: string;
    };
    if (!res.ok || !answer.access_token) {
      throw new Error(`Google sign-in failed (${res.status}): ${answer.error_description || answer.error || "no token"}`);
    }
    cached = { value: answer.access_token, expiresAt: Date.now() + (answer.expires_in ?? 3600) * 1000 };
    return cached.value;
  };

  return {
    projectId: () => read().project_id ?? "",
    accessToken: async (): Promise<string> => {
      if (cached && cached.expiresAt > Date.now() + 60_000) return cached.value;
      // Parallel requests share one sign-in.
      pending ??= fetchToken().finally(() => {
        pending = null;
      });
      return pending;
    },
  };
};
