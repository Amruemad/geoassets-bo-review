import { createWriteStream } from 'node:fs';
import { mkdtemp, open, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { FastifyRequest } from 'fastify';
import yauzl from 'yauzl';
import { AppError } from '../../core/errors';
import { MAX_PHOTO_BYTES } from '../photos/process';
import { ImportRefusal, MAX_CSV_BYTES } from './csv';

export const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // D-055: the CSV and all the photos together
const MAX_FILES = 40_000;
const MAX_ZIP_ENTRIES = 40_000;

/** The limit in force. IMPORT_MAX_UPLOAD_BYTES exists so that tests can reach the boundary without sending 500 MB. */
export const maxUploadBytes = (): number => {
  const n = Number(process.env.IMPORT_MAX_UPLOAD_BYTES);
  return Number.isInteger(n) && n > 0 ? n : MAX_UPLOAD_BYTES;
};

export interface StoredPhoto {
  /** Where the bytes are, in the import's own temporary folder. Null when the file was too large to be taken out of its ZIP. */
  path: string | null;
  size: number;
}

export interface Upload {
  dir: string;
  csv: Buffer;
  csvName: string;
  /** Uploaded photos by file name, lower case, without any folder (D-057). */
  photos: Map<string, StoredPhoto>;
}

// A file name as the CSV or the ZIP gives it: no folders, any slash style, case ignored (D-057).
export const photoKey = (name: string): string => path.posix.basename(name.replace(/\\/g, '/')).trim().toLowerCase();

const tooBig = () => new ImportRefusal('msg.import_reason_upload_too_large', {}, 413);

class Counter extends Transform {
  size = 0;
  constructor(private readonly onBytes: (n: number) => boolean) {
    super();
  }
  override _transform(chunk: Buffer, _enc: BufferEncoding, done: (err?: Error | null, data?: Buffer) => void) {
    this.size += chunk.length;
    // Over the limit: stop writing but keep reading, so the rest of the request is drained.
    done(null, this.onBytes(chunk.length) ? chunk : undefined);
  }
}

async function isZip(file: string, name: string): Promise<boolean> {
  if (/\.zip$/i.test(name)) return true;
  const fh = await open(file, 'r');
  try {
    const head = Buffer.alloc(4);
    await fh.read(head, 0, 4, 0);
    return head.equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  } finally {
    await fh.close();
  }
}

// Takes every file out of a ZIP into the temporary folder under a number, never under its own name, so a name such
// as ../../x can't reach any other place. Folders in the ZIP are ignored (D-057).
function readZip(file: string, label: string, dir: string, counter: { n: number }, budget: { left: number }, into: Map<string, StoredPhoto>): Promise<void> {
  const bad = () => new ImportRefusal('msg.import_reason_zip_invalid', { file: label });
  return new Promise((resolve, reject) => {
    yauzl.open(file, { lazyEntries: true, autoClose: true }, (err, zip) => {
      if (err || !zip) return reject(bad());
      let entries = 0;
      const fail = (e: unknown) => {
        zip.close();
        reject(e instanceof ImportRefusal ? e : bad());
      };
      zip.on('error', fail);
      zip.on('end', resolve);
      zip.on('entry', (entry: yauzl.Entry) => {
        if (++entries > MAX_ZIP_ENTRIES) return fail(bad());
        const key = photoKey(entry.fileName);
        if (/\/$/.test(entry.fileName) || key === '' || key.startsWith('._') || entry.fileName.startsWith('__MACOSX/')) return zip.readEntry();
        if (into.has(key)) return zip.readEntry(); // the first file with a name wins
        // A file over 10 MB is not taken out: it will be rejected for its size when a row names it.
        if (entry.uncompressedSize > MAX_PHOTO_BYTES) {
          into.set(key, { path: null, size: entry.uncompressedSize });
          return zip.readEntry();
        }
        budget.left -= entry.uncompressedSize;
        if (budget.left < 0) return fail(tooBig());
        zip.openReadStream(entry, (e2, stream) => {
          if (e2 || !stream) return fail(bad());
          const target = path.join(dir, `z${counter.n++}`);
          pipeline(stream, createWriteStream(target)).then(
            () => {
              into.set(key, { path: target, size: entry.uncompressedSize });
              zip.readEntry();
            },
            fail,
          );
        });
      });
      zip.readEntry();
    });
  });
}

// Reads the multipart request into a temporary folder: the CSV (field "csv") in memory, and every other file
// (field "photos": images and ZIPs) on disk, counting the total against the 500 MB limit. Nothing is saved to the
// database here, so a broken or cut-off upload saves nothing (US-050 AC3). The caller removes `dir`.
export async function receiveUpload(req: FastifyRequest): Promise<Upload> {
  const limit = maxUploadBytes();
  const dir = await mkdtemp(path.join(tmpdir(), 'ga-import-'));
  const upload: Upload = { dir, csv: Buffer.alloc(0), csvName: 'import.csv', photos: new Map() };
  try {
    let total = 0;
    let over = false;
    let csvFound = false;
    let csvTooLarge = false;
    const files: { path: string; name: string }[] = [];
    const count = (n: number) => {
      total += n;
      if (total > limit) over = true;
      return !over;
    };

    try {
      const parts = req.parts({ limits: { fileSize: limit + 1, files: MAX_FILES, parts: MAX_FILES + 20, fields: 20 } });
      for await (const part of parts) {
        if (part.type !== 'file') continue;
        if (part.fieldname === 'csv') {
          csvFound = true;
          upload.csvName = part.filename || upload.csvName;
          const chunks: Buffer[] = [];
          let size = 0;
          for await (const chunk of part.file as AsyncIterable<Buffer>) {
            count(chunk.length);
            size += chunk.length;
            if (size <= MAX_CSV_BYTES + 1) chunks.push(chunk);
            else csvTooLarge = true;
          }
          upload.csv = Buffer.concat(chunks);
        } else if (part.fieldname === 'photos' && part.filename) {
          const target = path.join(dir, `u${files.length}`);
          files.push({ path: target, name: part.filename });
          await pipeline(part.file, new Counter(count), createWriteStream(target));
        } else {
          part.file.resume();
        }
      }
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (code === 'FST_FILES_LIMIT' || code === 'FST_PARTS_LIMIT') throw tooBig();
      throw new AppError(400, 'msg.upload_failed');
    }

    if (over) throw tooBig();
    if (!csvFound) throw new ImportRefusal('msg.import_reason_no_csv');
    if (csvTooLarge) throw new ImportRefusal('msg.import_reason_too_large', {}, 413);

    const counter = { n: 0 };
    const budget = { left: limit };
    for (const f of files) {
      if (await isZip(f.path, f.name)) {
        await readZip(f.path, f.name, dir, counter, budget, upload.photos);
        continue;
      }
      const key = photoKey(f.name);
      if (key !== '' && !upload.photos.has(key)) upload.photos.set(key, { path: f.path, size: (await stat(f.path)).size });
    }
    return upload;
  } catch (err) {
    await rm(dir, { recursive: true, force: true });
    throw err;
  }
}

export const removeUpload = (dir: string) => rm(dir, { recursive: true, force: true });
