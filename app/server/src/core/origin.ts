import type { FastifyInstance } from 'fastify';
import { AppError } from './errors';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// D-070, D-083: with SameSite=Lax cookies, a state-changing request must carry the app's own Origin.
// Missing or foreign Origin: 403 msg.forbidden. GET is not checked. Runs before authentication.
export function installOriginCheck(app: FastifyInstance): void {
  app.addHook('onRequest', async (req) => {
    if (!WRITE_METHODS.has(req.method)) return;
    const origin = req.headers.origin;
    const host = req.headers.host?.toLowerCase();
    let ok = false;
    if (origin && host) {
      try {
        ok = new URL(origin).host.toLowerCase() === host;
      } catch {
        ok = false;
      }
    }
    if (!ok) throw new AppError(403, 'msg.forbidden');
  });
}
