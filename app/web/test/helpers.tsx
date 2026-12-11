import { configure, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { App } from '../src/App';
import { AuthProvider } from '../src/auth';
import i18n from '../src/i18n';

// The designs name their test hooks data-test, so Testing Library looks for that attribute.
configure({ testIdAttribute: 'data-test' });

export interface Recorded {
  method: string;
  path: string;
  body: unknown;
}

type Handler = (req: Recorded) => { status?: number; json?: unknown } | Promise<{ status?: number; json?: unknown }>;

// Stands in for the network only (the real server is covered by its own API tests).
export function installApi(handlers: Record<string, Handler>): Recorded[] {
  const calls: Recorded[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = String(input);
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    const rec = { method, path, body };
    calls.push(rec);
    const h = handlers[`${method} ${path}`] ?? handlers[`${method} ${path.split('?')[0]}`];
    const out = h ? await h(rec) : { status: 404, json: { code: 'msg.route_not_found', message: 'x' } };
    const status = out.status ?? 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => out.json ?? {},
    } as Response;
  }) as typeof fetch;
  return calls;
}

export const ADMIN = { id: 1, username: 'admin1', full_name: 'نورة العتيبي', role: 'admin', geofence_on: false, language: 'ar' };
export const DE = { id: 2, username: 'de1', full_name: 'خالد الدوسري', role: 'data_entry', geofence_on: false, language: 'ar' };
export const VIEWER = { id: 3, username: 'viewer1', full_name: 'سامي الشهري', role: 'viewer', geofence_on: false, language: 'ar' };

export const me = (user: unknown): Record<string, Handler> => ({ 'GET /api/auth/me': () => ({ json: { user } }) });
export const loggedOut: Record<string, Handler> = {
  'GET /api/auth/me': () => ({ status: 401, json: { code: 'msg.unauthorized', message: 'x' } }),
};

export function renderApp(path: string): ReturnType<typeof render> {
  return renderUi(<App />, path);
}

export function renderUi(ui: ReactElement, path = '/'): ReturnType<typeof render> {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  );
}

export async function useLang(lang: 'ar' | 'en'): Promise<void> {
  await i18n.changeLanguage(lang);
}
