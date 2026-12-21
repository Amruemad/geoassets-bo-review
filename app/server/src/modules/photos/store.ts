import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { FastifyBaseLogger } from 'fastify';

// Photos live on disk, outside the database (architecture section 3). The folder comes from PHOTO_DIR.
export function photoDir(): string {
  return process.env.PHOTO_DIR ?? path.resolve(process.cwd(), '../data/photos');
}

// Every stored name is a random UUID plus .jpg. The route accepts only this shape, so no path can escape the folder.
export const PHOTO_FILE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;
export const TEMP_FILE_RE = /^\.tmp-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// V2-T5 (correction 3, feature F2): write to a temp name in the same folder, then rename to a unique <uuid>.jpg
// before the database transaction so a half-written file is never referenced and an old photo is never overwritten.
export async function savePhotoFile(data: Buffer): Promise<string> {
  const dir = photoDir();
  const id = randomUUID();
  const tmpName = `.tmp-${id}`;
  const finalName = `${id}.jpg`;
  const tmpPath = path.join(dir, tmpName);
  const finalPath = path.join(dir, finalName);
  await mkdir(dir, { recursive: true });
  try {
    await writeFile(tmpPath, data);
    await rename(tmpPath, finalPath);
    return finalName;
  } catch (err) {
    await unlink(tmpPath).catch(() => undefined);
    throw err;
  }
}

export async function readPhotoFile(name: string): Promise<Buffer | null> {
  if (!PHOTO_FILE_RE.test(name)) return null;
  try {
    return await readFile(path.join(photoDir(), name));
  } catch {
    return null;
  }
}

// Best effort: missing files (ENOENT) are ignored; other failures are logged with the file name so the sweep can clean up.
export async function removePhotoFiles(names: string[], log?: Pick<FastifyBaseLogger, 'warn'>): Promise<void> {
  const valid = names.filter((n) => PHOTO_FILE_RE.test(n));
  await Promise.all(
    valid.map(async (n) => {
      try {
        await unlink(path.join(photoDir(), n));
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code !== 'ENOENT') {
          log?.warn({ event: 'photo_delete_failed', file: n, errCode: code ?? 'unknown' }, 'failed to delete old photo file');
        }
      }
    }),
  );
}
