import { Pool, PoolClient } from "pg";
import { DATABASE_URL } from "../helpers/environments";

/** The hub's database. The contact forms keep working without it (sheets and email only). */
export const databaseReady = () => Boolean(DATABASE_URL);

let pool: Pool | null = null;
let schema: Promise<void> | null = null;

const getPool = () => {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!pool) {
    pool = new Pool({
      connectionString: DATABASE_URL,
      max: 5,
      connectionTimeoutMillis: 10_000,
      query_timeout: 15_000,
    });
    // An idle connection that drops must not take the whole server down.
    pool.on("error", (err) => console.error("DATABASE", err.message));
  }
  return pool;
};

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS hub_conversations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    site_id text NOT NULL,
    -- form: answered by email. chat: answered through the site's own chat.
    channel text NOT NULL CHECK (channel IN ('form', 'chat')),
    -- The conversation's id in the site's own chat
    external_id text,
    name text NOT NULL DEFAULT '',
    email text NOT NULL DEFAULT '',
    phone text NOT NULL DEFAULT '',
    details text NOT NULL DEFAULT '',
    done boolean NOT NULL DEFAULT false,
    last_message_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (site_id, external_id)
  );
  -- What the site's client marked in the clients' page. Apart from "done", which is the inbox owner's.
  ALTER TABLE hub_conversations ADD COLUMN IF NOT EXISTS client_done boolean NOT NULL DEFAULT false;
  CREATE INDEX IF NOT EXISTS hub_conversations_last ON hub_conversations (last_message_at DESC);

  CREATE TABLE IF NOT EXISTS hub_messages (
    -- A chat message has the same id here and in the site it came from or went to, so it is never kept twice
    id uuid PRIMARY KEY,
    conversation_id uuid NOT NULL REFERENCES hub_conversations (id) ON DELETE CASCADE,
    from_owner boolean NOT NULL,
    body text NOT NULL,
    -- Only for our answers: whether the customer's side got it
    delivery text NOT NULL DEFAULT 'sent' CHECK (delivery IN ('sending', 'sent', 'failed')),
    -- Only for the customer's messages
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  -- Only for our answers in a chat whose site reports it: the customer's phone got it, and showed it
  ALTER TABLE hub_messages ADD COLUMN IF NOT EXISTS received boolean NOT NULL DEFAULT false;
  ALTER TABLE hub_messages ADD COLUMN IF NOT EXISTS seen boolean NOT NULL DEFAULT false;
  CREATE INDEX IF NOT EXISTS hub_messages_conversation ON hub_messages (conversation_id, created_at);

  CREATE TABLE IF NOT EXISTS hub_login_codes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL,
    code_hash text NOT NULL,
    attempts integer NOT NULL DEFAULT 0,
    used boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS hub_login_codes_email ON hub_login_codes (email, created_at DESC);

  CREATE TABLE IF NOT EXISTS hub_sessions (
    token_hash text PRIMARY KEY,
    email text NOT NULL,
    expires_at timestamptz NOT NULL
  );

  -- Phones with the inbox's app, one for each sign-in. Signing out removes the phone.
  CREATE TABLE IF NOT EXISTS hub_devices (
    session_hash text PRIMARY KEY REFERENCES hub_sessions (token_hash) ON DELETE CASCADE,
    push_token text NOT NULL UNIQUE,
    -- Whether the phone lets the app show notifications
    allowed boolean NOT NULL DEFAULT true,
    -- Sites this phone gets no notifications from
    muted_sites text[] NOT NULL DEFAULT '{}'
  );
`;

/** Creates the tables on first use. A failure is tried again on the next call. */
const ensureSchema = () => {
  schema ??= createSchema().catch((err) => {
    schema = null;
    throw err;
  });
  return schema;
};

const createSchema = async () => {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    // Two servers starting together (a deploy) must not create the tables at once
    await client.query("SELECT pg_advisory_xact_lock(770770)");
    await client.query(SCHEMA);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
};

export const query = async <T>(sql: string, values: unknown[] = []): Promise<T[]> => {
  await ensureSchema();
  return (await getPool().query(sql, values)).rows as T[];
};

export const transaction = async <T>(run: (client: PoolClient) => Promise<T>): Promise<T> => {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
};
