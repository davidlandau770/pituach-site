import { randomUUID } from "crypto";
import { query, transaction } from "../integrations/postgres";

export interface Conversation {
  id: string;
  siteId: string;
  channel: "form" | "chat";
  externalId: string | null;
  name: string;
  email: string;
  phone: string;
  details: string;
  done: boolean;
  lastMessageAt: Date;
}

export interface Message {
  id: string;
  fromOwner: boolean;
  body: string;
  delivery: "sending" | "sent" | "failed";
  received: boolean;
  seen: boolean;
  createdAt: Date;
}

export interface Person {
  name: string;
  email: string;
  phone: string;
  details: string;
}

export interface IncomingMessage {
  id: string;
  fromOwner: boolean;
  body: string;
  closes: boolean;
  received: boolean;
  seen: boolean;
  createdAt: Date;
}

const CONVERSATION = `c.id, c.site_id AS "siteId", c.channel, c.external_id AS "externalId", c.name, c.email, c.phone,
  c.details, c.done, c.last_message_at AS "lastMessageAt"`;
const MESSAGE = `id, from_owner AS "fromOwner", body, delivery, received, seen, created_at AS "createdAt"`;

/** What arrived and still waits for an answer, for the notification */
export interface Arrived {
  conversationId: string;
  messageId: string;
  body: string;
  createdAt: Date;
}

/** A contact form that was sent: a new conversation, answered by email */
export const addForm = (siteId: string, person: Omit<Person, "details">, body: string) =>
  transaction(async (client): Promise<Arrived> => {
    const { rows } = await client.query(
      `INSERT INTO hub_conversations (site_id, channel, name, email, phone) VALUES ($1, 'form', $2, $3, $4) RETURNING id`,
      [siteId, person.name, person.email, person.phone],
    );
    const saved = await client.query(
      `INSERT INTO hub_messages (id, conversation_id, from_owner, body) VALUES ($1, $2, false, $3)
       RETURNING id AS "messageId", conversation_id AS "conversationId", body, created_at AS "createdAt"`,
      [randomUUID(), rows[0].id, body],
    );
    return saved.rows[0];
  });

/**
 * The latest messages of a chat in one of the sites. The site sends them again with every new message, so a
 * message that was missed while this server was down arrives with the next one. Known messages are not added twice.
 * Returns the customer's new messages that were not answered yet, and up to when the older ones were.
 */
export const syncChat = (siteId: string, externalId: string, person: Person, messages: IncomingMessage[]) =>
  transaction(async (client) => {
    // Also locks the conversation, so two updates of one chat wait for each other
    const { rows } = await client.query(
      `INSERT INTO hub_conversations (site_id, channel, external_id, name, email, phone, details, last_message_at)
       VALUES ($1, 'chat', $2, $3, $4, $5, $6, to_timestamp(0))
       ON CONFLICT (site_id, external_id) DO UPDATE
         SET name = excluded.name, email = excluded.email, phone = excluded.phone, details = excluded.details
       RETURNING id`,
      [siteId, externalId, person.name, person.email, person.phone, person.details],
    );
    const id: string = rows[0].id;
    let latestNew: IncomingMessage | null = null;
    const added: string[] = [];
    for (const message of messages) {
      // An answer of ours that seemed to fail but did reach the site comes back here, and is then marked as sent.
      // What the customer received or saw stays so, even if an older update arrives late.
      const saved = await client.query(
        `INSERT INTO hub_messages (id, conversation_id, from_owner, body, created_at, received, seen)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET delivery = 'sent', received = hub_messages.received OR excluded.received,
           seen = hub_messages.seen OR excluded.seen
         WHERE hub_messages.conversation_id = excluded.conversation_id
         RETURNING (xmax = 0) AS added`,
        [message.id, id, message.fromOwner, message.body, message.createdAt, message.received, message.seen],
      );
      if (saved.rows[0]?.added) added.push(message.id);
      if (saved.rows[0]?.added && (!latestNew || message.createdAt >= latestNew.createdAt)) latestNew = message;
    }
    // What was answered, here or in the site itself, is no longer waiting
    const answered = await client.query(
      `UPDATE hub_messages SET read_at = now()
       WHERE conversation_id = $1 AND NOT from_owner AND read_at IS NULL
         AND created_at < (SELECT max(created_at) FROM hub_messages WHERE conversation_id = $1 AND from_owner)
       RETURNING created_at AS "createdAt"`,
      [id],
    );
    if (latestNew) {
      // A customer's new message opens the conversation again; the site's closing message closes it
      await client.query(
        `UPDATE hub_conversations SET last_message_at = greatest(last_message_at, $2),
           done = CASE WHEN $3 THEN true WHEN $4 THEN done ELSE false END
         WHERE id = $1`,
        [id, latestNew.createdAt, latestNew.closes, latestNew.fromOwner],
      );
    }
    const waiting = await client.query(
      `SELECT id AS "messageId", conversation_id AS "conversationId", body, created_at AS "createdAt" FROM hub_messages
       WHERE conversation_id = $1 AND id = ANY($2::uuid[]) AND NOT from_owner AND read_at IS NULL ORDER BY created_at, id`,
      [id, added],
    );
    return { conversationId: id, waiting: waiting.rows as Arrived[], readAt: latestOf(answered.rows) };
  });

const latestOf = (rows: { createdAt: Date }[]): Date | null =>
  rows.reduce<Date | null>((latest, { createdAt }) => (latest && latest >= createdAt ? latest : createdAt), null);

/** Deletes a customer's chats of one site: those listed, and any other kept under their email */
export const forgetChats = async (siteId: string, externalIds: string[], email: string) =>
  (
    await query(
      `DELETE FROM hub_conversations
       WHERE site_id = $1 AND channel = 'chat' AND (external_id = ANY($2::text[]) OR ($3 <> '' AND lower(email) = lower($3)))
       RETURNING id`,
      [siteId, externalIds, email],
    )
  ).length;

export interface ListFilter {
  done: boolean | null;
  siteId: string;
  search: string;
  limit: number;
}

const searchPattern = (search: string) => search && `%${search.replace(/[\\%_]/g, "\\$&")}%`;

export const listConversations = ({ done, siteId, search, limit }: ListFilter) =>
  query<Conversation & { unread: number; lastBody: string; lastFromOwner: boolean }>(
    `SELECT ${CONVERSATION}, last.body AS "lastBody", last.from_owner AS "lastFromOwner",
       (SELECT count(*)::int FROM hub_messages m WHERE m.conversation_id = c.id AND NOT m.from_owner AND m.read_at IS NULL) AS unread
     FROM hub_conversations c
     JOIN LATERAL (
       SELECT left(body, 200) AS body, from_owner FROM hub_messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1
     ) last ON true
     WHERE ($1::boolean IS NULL OR c.done = $1)
       AND ($2 = '' OR c.site_id = $2)
       AND ($3 = '' OR c.name ILIKE $3 OR c.email ILIKE $3 OR c.phone ILIKE $3
         OR EXISTS (SELECT 1 FROM hub_messages m WHERE m.conversation_id = c.id AND m.body ILIKE $3))
     ORDER BY c.last_message_at DESC, c.id
     LIMIT $4`,
    [done, siteId, searchPattern(search), limit],
  );

export const getConversation = async (id: string) =>
  (await query<Conversation>(`SELECT ${CONVERSATION} FROM hub_conversations c WHERE c.id = $1`, [id]))[0];

export const getMessages = (conversationId: string) =>
  query<Message>(`SELECT ${MESSAGE} FROM hub_messages WHERE conversation_id = $1 ORDER BY created_at, id`, [conversationId]);

/**
 * Marks what was shown as read: up to the last message on the screen, not one that arrived meanwhile.
 * Returns the time of the latest message that was unread until now, or null.
 */
export const markRead = async (conversationId: string, lastMessageId: string) => {
  const rows = await query<{ createdAt: Date }>(
    `UPDATE hub_messages SET read_at = now()
     WHERE conversation_id = $1 AND NOT from_owner AND read_at IS NULL
       AND created_at <= (SELECT created_at FROM hub_messages WHERE id = $2 AND conversation_id = $1)
     RETURNING created_at AS "createdAt"`,
    [conversationId, lastMessageId],
  );
  return latestOf(rows);
};

export const setDone = (id: string, done: boolean) =>
  query(`UPDATE hub_conversations SET done = $2 WHERE id = $1`, [id, done]);

/**
 * Keeps an answer before it is sent. Returns false if it is already on its way or sent, so a double click or a
 * repeated request does not send it twice; one that failed may be tried again.
 */
export const startReply = (conversationId: string, id: string, body: string) =>
  transaction(async (client) => {
    const { rowCount } = await client.query(
      `INSERT INTO hub_messages (id, conversation_id, from_owner, body, delivery) VALUES ($1, $2, true, $3, 'sending')
       ON CONFLICT (id) DO UPDATE SET delivery = 'sending', created_at = now()
         WHERE hub_messages.conversation_id = excluded.conversation_id AND hub_messages.from_owner
           AND hub_messages.body = excluded.body AND hub_messages.delivery = 'failed'`,
      [id, conversationId, body],
    );
    if (!rowCount) return false;
    await client.query(`UPDATE hub_conversations SET last_message_at = now() WHERE id = $1`, [conversationId]);
    return true;
  });

export const finishReply = (id: string, delivery: "sent" | "failed") =>
  query(
    // The site may have reported the answer as received before our request to it ended in an error
    `UPDATE hub_messages SET delivery = $2 WHERE id = $1 AND ($2 = 'sent' OR delivery = 'sending')`,
    [id, delivery],
  );

export const deliveryOf = async (id: string) =>
  (await query<Pick<Message, "delivery">>(`SELECT delivery FROM hub_messages WHERE id = $1 AND from_owner`, [id]))[0]?.delivery;

/** Answers that were on their way when the server stopped: nobody is waiting for them any more */
export const failStuckReplies = () =>
  query(`UPDATE hub_messages SET delivery = 'failed' WHERE delivery = 'sending' AND created_at < now() - interval '5 minutes'`);

// ---- The clients' page: contact forms only, and only of the sites given ----

export interface Lead {
  id: string;
  siteId: string;
  name: string;
  email: string;
  phone: string;
  body: string;
  done: boolean;
  // When an answer was sent from the inbox
  answeredAt: Date | null;
  createdAt: Date;
}

export const listLeads = (siteIds: string[], { done, search, limit }: Omit<ListFilter, "siteId">) =>
  query<Lead>(
    `SELECT c.id, c.site_id AS "siteId", c.name, c.email, c.phone, first.body, c.client_done AS done, c.created_at AS "createdAt",
       (SELECT max(created_at) FROM hub_messages m WHERE m.conversation_id = c.id AND m.from_owner AND m.delivery = 'sent') AS "answeredAt"
     FROM hub_conversations c
     JOIN LATERAL (
       SELECT body FROM hub_messages WHERE conversation_id = c.id AND NOT from_owner ORDER BY created_at, id LIMIT 1
     ) first ON true
     WHERE c.channel = 'form' AND c.site_id = ANY($1::text[])
       AND ($2::boolean IS NULL OR c.client_done = $2)
       AND ($3 = '' OR c.name ILIKE $3 OR c.email ILIKE $3 OR c.phone ILIKE $3 OR first.body ILIKE $3)
     ORDER BY c.created_at DESC, c.id
     LIMIT $4`,
    [siteIds, done, searchPattern(search), limit],
  );

/** Returns false when there is no such contact form in these sites */
export const setLeadDone = async (siteIds: string[], id: string, done: boolean) =>
  (
    await query(
      `UPDATE hub_conversations SET client_done = $3 WHERE id = $2 AND channel = 'form' AND site_id = ANY($1::text[]) RETURNING id`,
      [siteIds, id, done],
    )
  ).length > 0;

// ---- Sign in ----

export const CODE_MINUTES = 10;
export const CODE_ATTEMPTS = 5;
const CODES_PER_DAY = 20;

/** Returns false when a code was sent less than a minute ago, or too many were sent today */
export const saveLoginCode = (email: string, codeHash: string) =>
  transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`hub-login:${email}`]);
    await client.query(`DELETE FROM hub_login_codes WHERE created_at < now() - interval '1 day'`);
    const { rows } = await client.query(
      `SELECT count(*)::int AS today, coalesce(max(created_at) > now() - interval '1 minute', false) AS recent
       FROM hub_login_codes WHERE email = $1`,
      [email],
    );
    if (rows[0].recent || rows[0].today >= CODES_PER_DAY) return false;
    await client.query(`INSERT INTO hub_login_codes (email, code_hash) VALUES ($1, $2)`, [email, codeHash]);
    return true;
  });

/** Counts a try against the last code sent, and returns the code's hash while it may still be used */
export const tryLoginCode = async (email: string) =>
  (
    await query<{ id: string; codeHash: string }>(
      `UPDATE hub_login_codes SET attempts = attempts + 1
       WHERE id = (SELECT id FROM hub_login_codes WHERE email = $1 ORDER BY created_at DESC LIMIT 1)
         AND NOT used AND attempts < $2 AND created_at > now() - make_interval(mins => $3)
       RETURNING id, code_hash AS "codeHash"`,
      [email, CODE_ATTEMPTS, CODE_MINUTES],
    )
  )[0];

/** Returns false if the code was used already */
export const useLoginCode = async (id: string) =>
  (await query(`UPDATE hub_login_codes SET used = true WHERE id = $1 AND NOT used RETURNING id`, [id])).length > 0;

export const addSession = async (tokenHash: string, email: string, days: number) => {
  await query(`DELETE FROM hub_sessions WHERE expires_at < now()`);
  await query(`INSERT INTO hub_sessions (token_hash, email, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`, [
    tokenHash,
    email,
    days,
  ]);
};

/** `old`: a day or more passed since it was made or renewed */
export const getSession = async (tokenHash: string, days: number) =>
  (
    await query<{ email: string; old: boolean }>(
      `SELECT email, expires_at < now() + make_interval(days => $2 - 1) AS old
       FROM hub_sessions WHERE token_hash = $1 AND expires_at > now()`,
      [tokenHash, days],
    )
  )[0];

export const renewSession = (tokenHash: string, days: number) =>
  query(`UPDATE hub_sessions SET expires_at = now() + make_interval(days => $2) WHERE token_hash = $1`, [tokenHash, days]);

export const deleteSession = (tokenHash: string) => query(`DELETE FROM hub_sessions WHERE token_hash = $1`, [tokenHash]);

// ---- Phones that get notifications ----

export interface Device {
  token: string;
  allowed: boolean;
  muted: string[];
}

/** Firebase gives a phone a new token now and then, and a phone may sign in again: its choice of sites stays */
export const saveDevice = (sessionHash: string, token: string, allowed: boolean) =>
  transaction(async (client) => {
    const old = await client.query(
      `DELETE FROM hub_devices WHERE push_token = $2 AND session_hash <> $1 RETURNING muted_sites AS muted`,
      [sessionHash, token],
    );
    await client.query(
      `INSERT INTO hub_devices (session_hash, push_token, allowed, muted_sites) VALUES ($1, $2, $3, $4)
       ON CONFLICT (session_hash) DO UPDATE SET push_token = excluded.push_token, allowed = excluded.allowed`,
      [sessionHash, token, allowed, old.rows[0]?.muted ?? []],
    );
  });

export const getDevice = async (sessionHash: string) =>
  (
    await query<Device>(
      `SELECT push_token AS token, allowed, muted_sites AS muted FROM hub_devices WHERE session_hash = $1`,
      [sessionHash],
    )
  )[0];

export const setMutedSites = (sessionHash: string, siteIds: string[]) =>
  query(`UPDATE hub_devices SET muted_sites = $2 WHERE session_hash = $1`, [sessionHash, siteIds]);

/** Phones of owners who are still signed in. With a site, only those that did not mute it. */
export const devicesToNotify = async (siteId: string | null, owners: string[]) =>
  (
    await query<{ token: string }>(
      `SELECT d.push_token AS token FROM hub_devices d JOIN hub_sessions s ON s.token_hash = d.session_hash
       WHERE s.expires_at > now() AND s.email = ANY($2::text[]) AND ($1::text IS NULL OR NOT $1 = ANY(d.muted_sites))`,
      [siteId, owners],
    )
  ).map(({ token }) => token);

export const forgetDevice = (token: string) => query(`DELETE FROM hub_devices WHERE push_token = $1`, [token]);
