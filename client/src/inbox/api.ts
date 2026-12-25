/** The contact hub's API (server/src/hub). Same address as the page, so the sign-in cookie stays first-party. */

export interface Site {
  id: string;
  name: string;
}

export interface Me {
  email: string;
  sites: Site[];
  maxReply: number;
}

export interface Conversation {
  id: string;
  siteId: string;
  channel: "form" | "chat";
  name: string;
  email: string;
  phone: string;
  details: string;
  done: boolean;
  lastMessageAt: string;
}

export interface ConversationRow extends Conversation {
  unread: number;
  lastBody: string;
  lastFromOwner: boolean;
}

export interface Message {
  id: string;
  fromOwner: boolean;
  body: string;
  delivery: "sending" | "sent" | "failed";
  // Whether the customer's phone got our answer, and showed it. Known only in chats.
  received: boolean;
  seen: boolean;
  createdAt: string;
}

export interface ThreadData {
  conversation: Conversation;
  messages: Message[];
  replyProblem: string | null;
}

export interface DeviceData {
  // Whether the server is set up to send notifications
  ready: boolean;
  // The phone this page is open on, once the Android app reported it
  device: { allowed: boolean; muted: string[] } | null;
}

export type Status = "open" | "done" | "all";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const call = async <T>(path: string, body?: unknown): Promise<T> => {
  let res: Response;
  try {
    res = await fetch(`/api/hub${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("אין חיבור לשרת", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw new ApiError(data?.message || "השרת לא זמין כרגע", res.status);
  return data as T;
};

export const getMe = () => call<Me>("/me");
export const requestCode = (email: string) => call("/auth/code", { email });
export const login = (email: string, code: string) => call("/auth/login", { email, code });
export const logout = () => call("/auth/logout", {});

export const getConversations = (filter: { status: Status; site: string; q: string; limit: number }) =>
  call<{ conversations: ConversationRow[]; more: boolean }>(
    `/conversations?${new URLSearchParams({ ...filter, limit: String(filter.limit) })}`,
  );

export const getThread = (id: string) => call<ThreadData>(`/conversations/${encodeURIComponent(id)}`);
export const markRead = (id: string, lastMessageId: string) => call(`/conversations/${id}/read`, { lastMessageId });
export const sendReply = (id: string, messageId: string, body: string) =>
  call(`/conversations/${id}/reply`, { id: messageId, body });
export const setDone = (id: string, done: boolean) => call(`/conversations/${id}/done`, { done });

export const getDevice = () => call<DeviceData>("/device");
export const setMutedSites = (sites: string[]) => call("/device/muted", { sites });
export const testNotification = () => call("/device/test", {});
