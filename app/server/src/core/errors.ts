import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { languageFrom, message } from './messages';

export interface FieldError {
  field: string;
  code: string;
  params?: Record<string, string | number>;
}

// Thrown by routes and guards; the error handler turns it into { code, message, ... } in the user's language.
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly extra: { field?: string; params?: Record<string, string | number>; errors?: FieldError[] } = {},
  ) {
    super(code);
  }
}

export function validationError(errors: FieldError[]): AppError {
  const first = errors[0]!;
  return new AppError(422, first.code, { field: first.field, ...(first.params ? { params: first.params } : {}), errors });
}

export function requestLang(req: FastifyRequest) {
  return languageFrom(req.user?.language, req.headers['accept-language']);
}

function send(req: FastifyRequest, reply: FastifyReply, status: number, code: string, extra: AppError['extra'] = {}) {
  const lang = requestLang(req);
  const body: Record<string, unknown> = { code, message: message(code, lang, extra.params) };
  if (extra.field) body.field = extra.field;
  if (extra.params) body.params = extra.params;
  if (extra.errors) {
    body.errors = extra.errors.map((e) => ({
      field: e.field,
      code: e.code,
      message: message(e.code, lang, e.params),
      ...(e.params ? { params: e.params } : {}),
    }));
  }
  return reply.code(status).send(body);
}

function patternToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:\w+/g, '[^/]+');
  return new RegExp(`^${escaped}/?$`);
}

// Error mapping (D-070): every error is { code, message } with a message key, never a raw error.
// Unsupported methods on a known path are 405 with an Allow header; unknown paths are 404.
// Call before registering routes: the 405 rule learns the routes through the onRoute hook.
export function installErrorHandling(app: FastifyInstance): void {
  const routes: { re: RegExp; methods: Set<string> }[] = [];
  app.addHook('onRoute', (route) => {
    const methods = Array.isArray(route.method) ? route.method : [route.method];
    routes.push({ re: patternToRegExp(route.url), methods: new Set(methods.map(String)) });
  });

  app.setNotFoundHandler((req, reply) => {
    const path = req.url.split('?')[0]!;
    const allowed = new Set<string>();
    for (const r of routes) if (r.re.test(path)) r.methods.forEach((m) => allowed.add(m));
    if (allowed.size > 0) {
      reply.header('Allow', [...allowed].sort().join(', '));
      return send(req, reply, 405, 'msg.method_not_allowed');
    }
    return send(req, reply, 404, 'msg.route_not_found');
  });

  app.setErrorHandler((err: FastifyError | AppError, req, reply) => {
    if (err instanceof AppError) return send(req, reply, err.status, err.code, err.extra);
    const status = (err as FastifyError).statusCode;
    if (status && status >= 400 && status < 500) return send(req, reply, status, 'msg.bad_request');
    req.log.error({ err: { name: err.name, message: err.message } }, 'unexpected error');
    return send(req, reply, 500, 'msg.server_error');
  });
}
