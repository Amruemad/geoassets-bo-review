import { useTranslation } from 'react-i18next';
import type { ApiError } from './api';
import { formatNumber, toDisplayDigits } from './format';
import type { Lang } from './i18n';

type Params = Record<string, string | number>;

// Translation with the digit rule built in (US-047): numbers in params are shown in Arabic-Indic digits
// in the Arabic interface. Text values (names, usernames) are passed through unchanged.
export function useT() {
  const { t, i18n } = useTranslation();
  const lang: Lang = i18n.language === 'en' ? 'en' : 'ar';
  const tr = (key: string, params?: Params): string => {
    const shown: Params | undefined = params
      ? Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === 'number' ? formatNumber(v, lang) : v]))
      : undefined;
    return shown ? t(key, shown) : t(key);
  };
  // The message of a server error, from our own language files (so it follows the language switch at once).
  const errorText = (err: Pick<ApiError, 'code' | 'params'>): string => (i18n.exists(err.code) ? tr(err.code, err.params) : tr('msg.server_error'));
  return { t: tr, errorText, lang, n: (value: number) => formatNumber(value, lang), digits: (text: string) => toDisplayDigits(text, lang) };
}
