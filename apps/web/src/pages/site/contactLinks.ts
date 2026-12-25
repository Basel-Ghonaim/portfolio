import type { Language } from './language/languages.ts';

// How a client reaches the owner: the page's only copy of each address.
const WHATSAPP_URL = 'https://wa.me/972597063545';
export const EMAIL = 'baselghonaim@gmail.com';

/** The CV in each language. There is none in English yet, so that page offers none. */
export const CV_URLS: Record<Language, string | null> = {
  ar: '/cv/Basel_Ghonaim_CV_AR.pdf',
  en: null,
};

/** A WhatsApp chat with the owner, with the visitor's message already written when there is one. */
export const whatsAppUrl = (message?: string) =>
  message === undefined ? WHATSAPP_URL : `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
