import { crc32 } from 'node:zlib';
import { readdirSync } from 'node:fs';
import iconv from 'iconv-lite';
import { expect } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { owner, type Reply } from './helpers';
import { endWorld, inject, multipart, resetWorld, type Upload, type World } from './assets-helpers';
import type { TestApp } from './helpers';

export const HEADER = ['name', 'category', 'status', 'latitude', 'longitude', 'notes', 'photo_1', 'photo_2', 'photo_3'];

export type Cells = Partial<Record<(typeof HEADER)[number], string | number>>;

/** A row with defaults; every row of a test file gets a different place unless the test sets one. */
export function line(c: Cells): string[] {
  return HEADER.map((h) => String(c[h] ?? ''));
}

const quote = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export const toCsv = (rows: string[][]): string => rows.map((r) => r.map(quote).join(',')).join('\r\n');
export const csvText = (rows: Cells[]): string => toCsv([HEADER, ...rows.map(line)]);

/** The n-th test place: inside the fixture district A, about 111 m apart from its neighbours. */
export const spot = (n: number) => ({ latitude: (26.39 + n * 0.001).toFixed(6), longitude: '50.100000' });

export function utf8(text: string, bom = true): Buffer {
  return Buffer.concat([bom ? Buffer.from([0xef, 0xbb, 0xbf]) : Buffer.alloc(0), Buffer.from(text, 'utf8')]);
}
export const windows1256 = (text: string): Buffer => iconv.encode(text, 'windows-1256');

export interface ImportOptions {
  cookie: string | undefined;
  csv?: Buffer | string | null;
  photos?: Upload[];
  fileName?: string;
}

export async function postImport(app: FastifyInstance, o: ImportOptions): Promise<Reply> {
  const files: Upload[] = [];
  if (o.csv !== null && o.csv !== undefined) {
    files.push({ name: o.fileName ?? 'assets.csv', data: typeof o.csv === 'string' ? utf8(o.csv) : o.csv, type: 'text/csv', field: 'csv' });
  }
  for (const p of o.photos ?? []) files.push({ ...p, field: 'photos' });
  const { payload, contentType } = multipart({}, files);
  return inject(app, 'POST', '/api/imports', o.cookie, payload, contentType);
}

export const getReport = (app: FastifyInstance, cookie: string | undefined, id: number | string) =>
  inject(app, 'GET', `/api/imports/${id}`, cookie, undefined);

export interface Report {
  id: number;
  status: string;
  total: number;
  processed: number;
  counts: { saved: number; saved_nearby: number; duplicate: number; rejected: number; no_photo: number; unused_photos: number };
  rows: { row: number; result: string; reason_code: string; reason: string; asset_no: string | null; nearby_asset_nos: string[]; name: string }[];
}

/** Uploads, waits until the import has finished and returns the report. */
export async function runImport(app: FastifyInstance, o: ImportOptions): Promise<Report> {
  const res = await postImport(app, o);
  expect(res.status, res.raw).toBe(202);
  const id = res.body.import.id as number;
  for (let i = 0; i < 1200; i++) {
    const r = await getReport(app, o.cookie, id);
    expect(r.status, r.raw).toBe(200);
    if (r.body.import.status !== 'running') return r.body.import as Report;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('the import did not finish');
}

export const reasons = (r: Report) => r.rows.map((x) => `${x.row}:${x.reason_code}`);

// ---- one world per test, with import jobs cleaned first (they reference users) ----

export async function resetImportWorld(t: TestApp): Promise<World> {
  await owner.query("DELETE FROM import_job WHERE user_id IN (SELECT id FROM app_user WHERE username LIKE 't\\_%')");
  return resetWorld(t);
}

export async function endImportWorld(t: TestApp, photos: { remove: () => void }): Promise<void> {
  await owner.query("DELETE FROM import_job WHERE user_id IN (SELECT id FROM app_user WHERE username LIKE 't\\_%')");
  await endWorld(t, photos);
}

export async function savedAssets(): Promise<{ id: string; asset_no: string; name: string; lat: number; lng: number; photos: string; category_id: string; status: string; notes: string | null }[]> {
  const r = await owner.query(
    `SELECT a.id, a.asset_no, a.name, ST_Y(a.location) AS lat, ST_X(a.location) AS lng, a.category_id, a.status, a.notes,
            (SELECT count(*) FROM asset_photo p WHERE p.asset_id = a.id) AS photos
       FROM asset a WHERE a.created_by IN (SELECT id FROM app_user WHERE username LIKE 't\\_%') ORDER BY a.id`,
  );
  return r.rows;
}

export const filesIn = (dir: string): string[] => readdirSync(dir);

// A ZIP writer with stored (uncompressed) entries: enough for fixtures, no dependency.
export function makeZip(entries: { name: string; data: Buffer }[]): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, 'utf8');
    const crc = crc32(e.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(e.data.length, 18);
    local.writeUInt32LE(e.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4);
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(e.data.length, 20);
    dir.writeUInt32LE(e.data.length, 24);
    dir.writeUInt16LE(name.length, 28);
    dir.writeUInt32LE(offset, 42);
    parts.push(local, name, e.data);
    central.push(dir, name);
    offset += local.length + name.length + e.data.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, centralBuf, end]);
}
