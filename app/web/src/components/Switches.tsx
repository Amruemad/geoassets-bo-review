import { useSyncExternalStore } from 'react';
import { useAuth } from '../auth';
import type { Lang } from '../i18n';
import { getThemePref, setThemePref, subscribeTheme, type ThemePref } from '../theme';
import { useT } from '../useT';
import { Icon } from './Icon';

// Language switch (FR-052): always visible, options keep their own script. One track, one sliding thumb.
export function LangSwitch() {
  const { t, lang } = useT();
  const { changeLanguage } = useAuth();
  const options: { value: Lang; label: string }[] = [
    { value: 'ar', label: 'العربية' },
    { value: 'en', label: 'English' },
  ];
  return (
    <div className="seg" role="group" aria-label={t('lang.switch')} data-test="language-switch">
      {options.map((o) => (
        <button key={o.value} type="button" lang={o.value} aria-pressed={lang === o.value} onClick={() => changeLanguage(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const THEMES: { value: ThemePref; key: string; icon: string }[] = [
  { value: 'system', key: 'theme.system', icon: 'ph-desktop' },
  { value: 'light', key: 'theme.light', icon: 'ph-sun' },
  { value: 'dark', key: 'theme.dark', icon: 'ph-moon' },
];

export function useThemePref(): ThemePref {
  return useSyncExternalStore(subscribeTheme, getThemePref, () => 'system');
}

// Theme switch (D-075, D-082): icon, label and a check on the selected option, so it never relies on colour.
export function ThemeSwitch() {
  const { t } = useT();
  const pref = useThemePref();
  return (
    <div className="seg s3" role="group" aria-label={t('theme.label')} data-test="theme-switch">
      {THEMES.map((o) => (
        <button key={o.value} type="button" aria-pressed={pref === o.value} onClick={() => setThemePref(o.value)}>
          <Icon name={o.icon} />
          <span>{t(o.key)}</span>
          <Icon name="ph-check" className="ck" />
        </button>
      ))}
    </div>
  );
}
