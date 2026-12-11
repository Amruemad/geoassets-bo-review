import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Photos live on disk, outside the database (architecture section 3). The folder comes from PHOTO_DIR.
export function photoDir(): string {
  return process.env.PHOTO_DIR ?? path.resolve(process.cwd(), '../data/photos');
}

// Every stored name is a random UUID plus .jpg. The route accepts only this shape, so no path can escape the folder.
export const PHOTO_FILE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;

export async function savePhotoFile(data: Buffer): Promise<string> {
  const name = `${randomUUID()}.jpg`;
  await mkdir(photoDir(), { recursive: true });
  await writeFile(path.join(photoDir(), name), data);
  return name;
}

export async function readPhotoFile(name: string): Promise<Buffer | null> {
  if (!PHOTO_FILE_RE.test(name)) return null;
  try {
    return await readFile(path.join(photoDir(), name));
  } catch {
    return null;
  }
}

// Best effort: a file that is already gone is not an error.
export async function removePhotoFiles(names: string[]): Promise<void> {
  await Promise.all(names.filter((n) => PHOTO_FILE_RE.test(n)).map((n) => unlink(path.join(photoDir(), n)).catch(() => undefined)));
}
