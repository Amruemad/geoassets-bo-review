import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { AppError } from '../../core/errors';
import type { Guards } from '../../core/session';
import { PHOTO_FILE_RE, readPhotoFile } from './store';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

// GET /api/photos/:file (US-012 AC9, US-015 AC5): needs a session; photos of a deleted asset are 404 for everyone but admins.
export function registerPhotos(app: FastifyInstance, { pool, guards }: Deps): void {
  app.get<{ Params: { file: string } }>('/api/photos/:file', { onRequest: guards.requireSession }, async (req, reply) => {
    const file = req.params.file;
    if (!PHOTO_FILE_RE.test(file)) throw new AppError(404, 'msg.not_found');
    const { rows } = await pool.query<{ deleted: boolean }>(
      'SELECT a.deleted_at IS NOT NULL AS deleted FROM asset_photo p JOIN asset a ON a.id = p.asset_id WHERE p.file_name = $1',
      [file],
    );
    if (rows.length === 0 || (rows[0]!.deleted && req.user!.role !== 'admin')) throw new AppError(404, 'msg.not_found');
    const data = await readPhotoFile(file);
    if (!data) throw new AppError(404, 'msg.not_found');
    return reply
      .type('image/jpeg')
      .header('Cache-Control', 'private, max-age=3600')
      .header('X-Content-Type-Options', 'nosniff')
      .send(data);
  });
}
