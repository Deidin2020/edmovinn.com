import { expect, it } from 'vitest';
import { WHATSAPP_URL, whatsappLink } from '@/lib/contact';
it('uses the owner-supplied WhatsApp destination', () => {
  expect(WHATSAPP_URL).toBe('https://wa.me/905550772000');
});
it('labels each language and intent once without changing the number', () => {
  for (const language of ['ar', 'en', 'tr'] as const) {
    const texts = new Set();
    for (const intent of ['rooms', 'booking', 'account', 'listing'] as const) {
      const href = whatsappLink(undefined, language, intent);
      const url = new URL(href);
      expect(url.origin + url.pathname).toBe(WHATSAPP_URL);
      expect(url.searchParams.get('text')).toMatch(/^\[EDMOVINN-WEB\] .+/);
      expect(whatsappLink(href, language, intent)).toBe(href);
      texts.add(url.searchParams.get('text'));
    }
    expect(texts.size).toBe(4);
  }
});
it('preserves custom text, other query parameters and non-WhatsApp destinations', () => {
  const link = 'https://api.whatsapp.com/send?phone=905550772000&text=A%26B';
  const url = new URL(whatsappLink(link, 'en', 'rooms'));
  expect(url.searchParams.getAll('text')).toEqual(['[EDMOVINN-WEB] A&B']);
  expect(url.searchParams.get('phone')).toBe('905550772000');
  expect(whatsappLink('/list', 'ar', 'listing')).toBe('/list');
});
