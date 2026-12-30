export const CONTACT_EMAIL = 'operations@edmovinn.com';
export const CONTACT_PHONE = '+905550772000';
export const CONTACT_PHONE_DISPLAY = '+90 555 077 20 00';
export const CONTACT_ADDRESS = 'Mehmet Akif, 4.Can Sk No: 36-38, 34307 Küçükçekmece/İstanbul';
export const WHATSAPP_URL = 'https://wa.me/905550772000';
const messages = {
  ar: {
    rooms: "مرحبًا، ما الغرف المتاحة وما أسعارها؟",
    booking: "مرحبًا، أحتاج مساعدة بخصوص حجزي.",
    account: "مرحبًا، أحتاج مساعدة بخصوص حسابي.",
    listing: "مرحبًا، أود إضافة عقاري إلى إدموف إن.",
  },
  en: {
    rooms: "Hello, which rooms are available and how much do they cost?",
    booking: "Hello, I need help with my booking.",
    account: "Hello, I need help with my account.",
    listing: "Hello Edmovinn, I would like to list my property.",
  },
  tr: {
    rooms: "Merhaba, hangi odalar müsait ve fiyatları nedir?",
    booking: "Merhaba, rezervasyonumla ilgili yardım almak istiyorum.",
    account: "Merhaba, hesabımla ilgili yardım almak istiyorum.",
    listing: "Merhaba, tesisimi Edmovinn’e eklemek istiyorum.",
  },
};

export function whatsappLink(
  destination: string | undefined,
  language: keyof typeof messages,
  intent: keyof typeof messages.en,
) {
  const raw = destination || WHATSAPP_URL;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return raw;
  }
  if (!["wa.me", "api.whatsapp.com", "web.whatsapp.com", "www.whatsapp.com"].includes(url.hostname)
    && url.protocol !== "whatsapp:") return raw;
  const tag = "[EDMOVINN-WEB]";
  const original = url.searchParams.get("text")?.trim();
  const text = original?.startsWith(tag) ? original : tag + " " + (original || messages[language][intent]);
  url.searchParams.set("text", text);
  return url.href;
}
