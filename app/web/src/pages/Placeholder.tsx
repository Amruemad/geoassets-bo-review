import { useT } from '../useT';

// Screens that other tasks build (map, assets, import, dashboard, deleted assets). The route, the role guard
// and the menu item already exist, so only the page body is missing.
export function Placeholder({ titleKey }: { titleKey: string }) {
  const { t } = useT();
  return (
    <div data-test="placeholder">
      <h1 className="ttl">{t(titleKey)}</h1>
      <p className="hint">{t('page.soon')}</p>
    </div>
  );
}
