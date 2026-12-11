import { Link } from 'react-router';
import { useT } from '../useT';
import { Icon } from './Icon';

// Page 13: the refusal block. Nothing about the page that was asked for is shown (US-003 AC4).
export function Forbidden() {
  const { t } = useT();
  return (
    <div className="center" data-test="no-permission">
      <section className="nope" data-test="forbidden" role="alert" aria-labelledby="fh">
        <span className="badge" aria-hidden="true">
          <Icon name="ph-lock-key" className="big" />
        </span>
        <h1 id="fh">{t('forbidden.title')}</h1>
        <p>{t('msg.forbidden')}</p>
        <Link className="btn pri" to="/map" data-test="back-home">
          <Icon name="ph-house" />
          <span>{t('action.go_home')}</span>
        </Link>
      </section>
    </div>
  );
}

// Unknown address: same layout, a neutral message.
export function NotFound() {
  const { t } = useT();
  return (
    <div className="center" data-test="not-found">
      <section className="nope" role="alert" aria-labelledby="nh">
        <span className="badge" aria-hidden="true">
          <Icon name="ph-map-pin" className="big" />
        </span>
        <h1 id="nh">{t('msg.route_not_found')}</h1>
        <Link className="btn pri" to="/map" data-test="back-home">
          <Icon name="ph-house" />
          <span>{t('action.go_home')}</span>
        </Link>
      </section>
    </div>
  );
}
