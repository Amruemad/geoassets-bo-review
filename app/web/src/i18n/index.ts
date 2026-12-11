import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './ar.json';
import en from './en.json';

export type Lang = 'ar' | 'en';

// Arabic is the default language (bilingual-rtl). The choice is remembered on the device.
export const DEFAULT_LANG: Lang = 'ar';
const STORAGE_KEY = 'ga-lang';

export function dirOf(lang: string): 'rtl' | 'ltr' {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

function savedLang(): Lang {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  const value = window.localStorage.getItem(STORAGE_KEY);
  return value === 'en' || value === 'ar' ? value : DEFAULT_LANG;
}

function applyToDocument(lang: string): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = dirOf(lang);
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: savedLang(),
  fallbackLng: DEFAULT_LANG,
  interpolation: { escapeValue: false }, // React escapes the text
});

i18n.on('languageChanged', (lang) => {
  applyToDocument(lang);
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, lang);
});
applyToDocument(i18n.language);

export default i18n;
