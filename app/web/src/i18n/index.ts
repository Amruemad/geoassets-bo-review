import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './ar.json';
import en from './en.json';

export type Lang = 'ar' | 'en';

// Arabic is the default language (bilingual-rtl). The choice is remembered on the device.
export const DEFAULT_LANG: Lang = 'ar';
export const LANG_KEY = 'ga-lang';

export function dirOf(lang: string): 'rtl' | 'ltr' {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

function savedLang(): Lang {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  const value = window.localStorage.getItem(LANG_KEY);
  return value === 'en' || value === 'ar' ? value : DEFAULT_LANG;
}

function applyToDocument(lang: string): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = dirOf(lang);
}

// Flat keys ("msg.login_failed") and {name} placeholders, the same as the server message files, so the
// msg.* keys are copied unchanged.
void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: savedLang(),
  fallbackLng: DEFAULT_LANG,
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false, prefix: '{', suffix: '}' }, // React escapes the text
});

i18n.on('languageChanged', (lang) => {
  applyToDocument(lang);
  if (typeof window !== 'undefined') window.localStorage.setItem(LANG_KEY, lang);
});
applyToDocument(i18n.language);

export default i18n;
