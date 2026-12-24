// How a client reaches the owner: the page's only copy of each address.
const WHATSAPP_URL = 'https://wa.me/972597063545';
export const EMAIL = 'baselghonaim@gmail.com';
export const CV_URL = '/cv/Basel_Ghonaim_CV_AR.pdf';

/** A WhatsApp chat with the owner, with the visitor's message already written when there is one. */
export const whatsAppUrl = (message?: string) =>
  message === undefined ? WHATSAPP_URL : `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
