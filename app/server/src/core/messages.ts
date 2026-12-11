import ar from './messages/ar.json';
import en from './messages/en.json';

export type Lang = 'ar' | 'en';
export type MessageCode = keyof typeof ar;

const TEXT: Record<Lang, Record<string, string>> = { ar, en };

// All user-facing server text lives in messages/ar.json and en.json (same keys; messages.test.ts).
export function message(code: string, lang: Lang, params: Record<string, string | number> = {}): string {
  const text = TEXT[lang][code] ?? TEXT.ar['msg.server_error']!;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole));
}

// The language of a reply: the user's saved language, else the browser's Accept-Language, else Arabic (default).
export function languageFrom(saved: Lang | undefined, acceptLanguage: string | undefined): Lang {
  if (saved) return saved;
  const first = (acceptLanguage ?? '').split(',')[0]?.trim().toLowerCase() ?? '';
  return first.startsWith('en') ? 'en' : 'ar';
}
