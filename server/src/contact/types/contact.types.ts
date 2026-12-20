export interface ContactFormBody {
  name: string;
  email: string;
  message: string;
  phone?: string;
  clientId: string;
  // Only honoured with a valid x-contact-key (see ContactSite.apiKey).
  ownerSubject?: string;
  confirmation?: { subject?: string; html?: string };
}
