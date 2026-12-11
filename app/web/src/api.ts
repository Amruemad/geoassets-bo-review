// One small fetch wrapper for the JSON API. The session is an HttpOnly cookie, so nothing is stored here.
export interface ApiFieldError {
  field: string;
  code: string;
  params?: Record<string, string | number>;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly field?: string,
    readonly params?: Record<string, string | number>,
    readonly errors?: ApiFieldError[],
  ) {
    super(code);
  }
}

interface Handlers {
  onUnauthorized?: () => void;
  onForbidden?: () => void;
}
let handlers: Handlers = {};
export function setApiHandlers(next: Handlers): void {
  handlers = next;
}

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** The caller handles 401 itself (login, and the first "who am I" call). */
  quiet401?: boolean;
}

export async function api<T>(path: string, { method = 'GET', body, quiet401 = false }: ApiOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'msg.load_failed');
  }
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok) return json as T;

  const err = new ApiError(
    res.status,
    typeof json.code === 'string' ? json.code : 'msg.server_error',
    typeof json.field === 'string' ? json.field : undefined,
    json.params as ApiError['params'],
    Array.isArray(json.errors) ? (json.errors as ApiFieldError[]) : undefined,
  );
  if (res.status === 401 && !quiet401) handlers.onUnauthorized?.();
  if (res.status === 403) handlers.onForbidden?.();
  throw err;
}

// For callers that cannot use api() (an upload with a progress bar): the same reaction to 401 and 403.
export function reportStatus(status: number): void {
  if (status === 401) handlers.onUnauthorized?.();
  if (status === 403) handlers.onForbidden?.();
}
