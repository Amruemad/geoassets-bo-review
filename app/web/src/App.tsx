import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Route, Routes } from 'react-router';
import i18n from './i18n';

// Placeholder page for TASK-006: the app name in the current language and a language switch.
export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
    </Routes>
  );
}

function Home() {
  const { t } = useTranslation();

  useEffect(() => {
    document.title = t('app.name');
  }, [t]);

  const other = i18n.language === 'ar' ? 'en' : 'ar';

  return (
    <main className="home">
      <h1>{t('app.name')}</h1>
      <p>{t('app.placeholder')}</p>
      <button type="button" onClick={() => void i18n.changeLanguage(other)}>
        {t('lang.other')}
      </button>
    </main>
  );
}
