// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, installApi, renderApp, useLang } from './helpers';

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

describe('forced password change gate (V2-T9)', () => {
  it('shows ChangePassword when must_change_password is true and unlocks after saving', async () => {
    const calls = installApi({
      'GET /api/auth/me': () => ({ json: { user: { ...ADMIN, must_change_password: true } } }),
      'POST /api/auth/change-password': () => ({ json: { user: { ...ADMIN, must_change_password: false } } }),
      'GET /api/assets': () => ({ json: { assets: [], total: 0, page: 1, page_size: 25 } }),
      'GET /api/categories': () => ({ json: { categories: [] } }),
    });
    renderApp('/assets');
    expect(await screen.findByTestId('change-password-gate')).toBeTruthy();

    fireEvent.change(screen.getByTestId('current-password'), { target: { value: 'TempPass2026' } });
    fireEvent.change(screen.getByTestId('new-password'), { target: { value: 'FinalPass2026' } });
    fireEvent.change(screen.getByTestId('confirm-password'), { target: { value: 'FinalPass2026' } });
    fireEvent.click(screen.getByTestId('submit-password'));

    await waitFor(() => expect(screen.queryByTestId('change-password-gate')).toBeNull());
    expect(calls.some((c) => c.method === 'POST' && c.path === '/api/auth/change-password')).toBe(true);
  });
});
