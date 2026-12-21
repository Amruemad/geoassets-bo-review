import multipart from '@fastify/multipart';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { AppError } from '../../core/errors';
import { requestLang } from '../../core/errors';
import { message } from '../../core/messages';
import type { Guards } from '../../core/session';
import { MAX_PHOTO_BYTES } from '../photos/process';
import { registerPhotos } from '../photos/routes';
import { MAX_UPLOADS, readWriteForm } from './form';
import { listAssets, mapAssets, parseFilters, parsePage } from './list';
import { createAsset, deleteAsset, updateAsset, type WriteResult } from './service';
import { loadAssetView, parseRef } from './view';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

type Query = Record<string, unknown>;

// The nearby warning is a 409 that carries the list (US-013 AC11); nothing was saved.
function sendNearby(req: FastifyRequest, reply: FastifyReply, result: Extract<WriteResult, { kind: 'nearby' }>) {
  const code = 'msg.nearby_warning';
  return reply.code(409).send({ code, message: message(code, requestLang(req)), nearby: result.nearby });
}

// Assets API (US-009…US-023). Photos travel inside the create and edit request (D-070).
// This one call also registers the photo routes of the same feature.
export function registerAssets(app: FastifyInstance, { pool, guards }: Deps): void {
  app.register(multipart, { throwFileSizeLimit: false, limits: { fileSize: MAX_PHOTO_BYTES, files: MAX_UPLOADS, fields: 30, parts: 60 } });

  const anyUser = { onRequest: guards.requireSession };
  const adminOnly = { onRequest: guards.requireRole('admin') };

  app.get('/api/assets', anyUser, async (req) => listAssets(pool, parseFilters(req.query as Query), parsePage(req.query as Query)));
  app.get('/api/assets/map', anyUser, async (req) => mapAssets(pool, parseFilters(req.query as Query)));

  app.post('/api/assets', adminOnly, async (req, reply) => {
    const result = await createAsset(pool, req.user!, requestLang(req), await readWriteForm(req), req.log);
    if (result.kind === 'nearby') return sendNearby(req, reply, result);
    return reply.code(201).send({ asset: result.asset });
  });

  app.get<{ Params: { id: string } }>('/api/assets/:id', anyUser, async (req) => {
    const asset = await loadAssetView(pool, parseRef(req.params.id), req.user!);
    // V2-T4: a deleted asset returns 404 for everyone, including administrators.
    if (!asset || asset.deleted) throw new AppError(404, 'msg.not_found');
    return { asset };
  });

  app.put<{ Params: { id: string } }>('/api/assets/:id', adminOnly, async (req, reply) => {
    const result = await updateAsset(pool, req.user!, requestLang(req), req.params.id, await readWriteForm(req), req.log);
    if (result.kind === 'nearby') return sendNearby(req, reply, result);
    return { asset: result.asset };
  });

  app.delete<{ Params: { id: string } }>('/api/assets/:id', adminOnly, async (req) => ({
    asset: await deleteAsset(pool, req.user!, req.params.id),
  }));

  registerPhotos(app, { pool, guards });
}
