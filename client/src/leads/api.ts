import { call, type Site, type Status } from "../inbox/api";

/** The clients' page (server/src/hub/hub.leads.ts): the contact forms of the signed-in client's sites. */

export interface Lead {
  id: string;
  siteId: string;
  name: string;
  email: string;
  phone: string;
  body: string;
  done: boolean;
  // When an answer was sent to them by email from the inbox
  answeredAt: string | null;
  createdAt: string;
}

export interface Filter {
  status: Status;
  site: string;
  q: string;
}

export const getMe = () => call<{ email: string; sites: Site[] }>("/leads/me");
export const requestCode = (email: string) => call("/leads/auth/code", { email });
export const login = (email: string, code: string) => call("/leads/auth/login", { email, code });

export const getLeads = (filter: Filter, limit: number) =>
  call<{ leads: Lead[]; more: boolean }>(`/leads?${new URLSearchParams({ ...filter, limit: String(limit) })}`);
export const setLeadDone = (id: string, done: boolean) => call(`/leads/${id}/done`, { done });
export const exportUrl = (filter: Filter) => `/api/hub/leads/export?${new URLSearchParams({ ...filter })}`;
