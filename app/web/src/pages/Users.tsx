import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { useT } from '../useT';
import { Loading } from './fields';

export interface UserRow {
  id: number;
  username: string;
  full_name: string;
  role: 'admin' | 'data_entry' | 'viewer';
  active: boolean;
  geofence_on: boolean;
  districts: { id: number; name_ar: string; name_en: string | null }[];
}

export type UsersLoad = { state: 'loading' } | { state: 'error' } | { state: 'ready'; users: UserRow[] };

export function useUsers(): [UsersLoad, () => void] {
  const [load, setLoad] = useState<UsersLoad>({ state: 'loading' });
  const reload = useCallback(() => {
    // Keep the rows on screen while a fresh copy loads, so a save does not flash the loading state.
    setLoad((prev) => (prev.state === 'ready' ? prev : { state: 'loading' }));
    api<{ users: UserRow[] }>('/api/users')
      .then((r) => setLoad({ state: 'ready', users: r.users }))
      .catch(() => setLoad({ state: 'error' }));
  }, []);
  useEffect(reload, [reload]);
  return [load, reload];
}

function Status({ active }: { active: boolean }) {
  const { t } = useT();
  return (
    <span className={`act${active ? '' : ' off'}`}>
      <Icon name={active ? 'ph-check-circle' : 'ph-x-circle'} />
      <span>{t(active ? 'user.active' : 'user.deactivated')}</span>
    </span>
  );
}

// Screen 10, list (US-004 to US-007). Admin only. 50 users, so no paging and no search.
export function Users() {
  const { t } = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const [load, reload] = useUsers();
  const [toast, setToast] = useState(Boolean((location.state as { saved?: boolean } | null)?.saved));

  const summary = (u: UserRow) =>
    u.role !== 'data_entry' ? '—' : u.geofence_on ? t('geofence.on_n', { n: u.districts.length }) : t('geofence.off');

  return (
    <>
      <h1 className="ttl">{t('users')}</h1>
      <div className="bar">
        <button type="button" className="btn pri" data-test="add-user" onClick={() => navigate('/users/new')}>
          <Icon name="ph-plus" />
          <span>{t('user.new')}</span>
        </button>
      </div>

      {load.state === 'loading' && <Loading label={t('loading')} />}
      {load.state === 'error' && (
        <div className="ban e" role="alert" data-test="state-error">
          <Icon name="ph-warning-circle" />
          <div>
            <p>{t('msg.load_failed')}</p>
            <button type="button" className="btn sec" style={{ marginBlockStart: 8 }} onClick={reload}>
              <span>{t('action.retry')}</span>
            </button>
          </div>
        </div>
      )}

      {load.state === 'ready' && (
        <>
          <ul className="rows on-phone">
            {load.users.map((u) => (
              <li key={u.id}>
                <button type="button" className="row" data-test="user-row" onClick={() => navigate(`/users/${u.id}`)}>
                  <span className="tile">
                    <Icon name="ph-user" />
                  </span>
                  <span className="grow">
                    <b><bdi>{u.full_name}</bdi></b>
                    <small><bdi dir="ltr">{u.username}</bdi></small>
                    <small>{u.role === 'data_entry' ? `${t('role.data_entry')} · ${summary(u)}` : t(`role.${u.role}`)}</small>
                  </span>
                  <Status active={u.active} />
                  <Icon name="ph-caret-right" flip />
                </button>
              </li>
            ))}
          </ul>
          <div className="tw on-desk">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('user.full_name')}</th>
                  <th>{t('user.username')}</th>
                  <th>{t('user.role')}</th>
                  <th>{t('geofencing')}</th>
                  <th>{t('user.state')}</th>
                  <th>{t('action.edit')}</th>
                </tr>
              </thead>
              <tbody>
                {load.users.map((u) => (
                  <tr key={u.id} data-test="user-row">
                    <td><bdi>{u.full_name}</bdi></td>
                    <td><bdi dir="ltr">{u.username}</bdi></td>
                    <td>{t(`role.${u.role}`)}</td>
                    <td>{summary(u)}</td>
                    <td><Status active={u.active} /></td>
                    <td>
                      <button type="button" className="btn" onClick={() => navigate(`/users/${u.id}`)}>
                        <Icon name="ph-caret-right" flip />
                        <span>{t('action.edit')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {toast && <Toast text={t('msg.user_saved')} onDone={() => setToast(false)} />}
    </>
  );
}
