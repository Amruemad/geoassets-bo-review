import { parse } from 'csv-parse/sync';
import ExcelJS from 'exceljs';
import yauzl from 'yauzl';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { addCategory, inject, jpeg, startWorld, type World } from './assets-helpers';
import { owner } from './helpers';
import { endImportWorld, HEADER, resetImportWorld, runImport, savedAssets, toCsv } from './imports-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endImportWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetImportWorld(ctx.t);
});

const fetchTemplate = (cookie: string | undefined) => ctx.t.app.inject({ method: 'GET', url: '/api/imports/template.xlsx', headers: { host: 'app.test', ...(cookie ? { cookie } : {}) } });

async function load(cookie: string) {
  const res = await fetchTemplate(cookie);
  expect(res.statusCode).toBe(200);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(res.rawPayload as unknown as ArrayBuffer);
  return { wb, bytes: res.rawPayload, res };
}

function zipText(buf: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buf, { lazyEntries: true }, (err, zip) => {
      if (err) return reject(err);
      const parts: string[] = [];
      zip.on('entry', (e: yauzl.Entry) => {
        zip.openReadStream(e, (err2, stream) => {
          if (err2) return reject(err2);
          const chunks: Buffer[] = [];
          stream.on('data', (c: Buffer) => chunks.push(c));
          stream.on('end', () => {
            parts.push(Buffer.concat(chunks).toString('utf8'));
            zip.readEntry();
          });
        });
      });
      zip.on('end', () => resolve(parts.join('\n')));
      zip.readEntry();
    });
  });
}

describe('Excel template (US-033)', () => {
  it('AC1 is an .xlsx whose data sheet has the header and 3 sample rows, one with a photo file name', async () => {
    const { wb, res } = await load(w.c.admin2);
    expect(res.headers['content-type']).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(String(res.headers['content-disposition'])).toContain('attachment');
    const ws = wb.worksheets[0]!;
    expect(ws.getRow(1).values).toEqual([undefined, ...HEADER]);
    expect(ws.rowCount).toBe(4);
    const photo = [2, 3, 4].map((r) => String(ws.getRow(r).getCell(7).value ?? ''));
    expect(photo.filter((p) => p !== '')).toHaveLength(1);
  });

  it('AC2 has a drop-down of the category names and of the 3 statuses, and no newer functions', async () => {
    const { wb, bytes } = await load(w.c.admin2);
    const ws = wb.worksheets[0]!;
    const validations = Object.entries((ws as unknown as { dataValidations: { model: Record<string, { type: string; formulae: string[] }> } }).dataValidations.model);
    const category = validations.find(([range]) => range.startsWith('B2'))!;
    const status = validations.find(([range]) => range.startsWith('C2'))!;
    expect(category[1]).toMatchObject({ type: 'list' });
    expect(status[1]).toMatchObject({ type: 'list' });
    const lists = wb.getWorksheet('Lists')!;
    const column = (c: number) => lists.getColumn(c).values.slice(2).map(String);
    expect(column(1)).toEqual(expect.arrayContaining(['الأشجار', 'أعمدة الإنارة']));
    expect(column(2)).toEqual(['بحالة جيدة', 'يحتاج إلى صيانة', 'خارج الخدمة']);
    const xml = await zipText(bytes);
    expect(xml).not.toMatch(/XLOOKUP|_xlfn|_xlws|FILTER\(|UNIQUE\(|SEQUENCE\(|LET\(/);
  });

  it('AC3 lists a category that was added today', async () => {
    await addCategory('T9 Waste bins', 10);
    const { wb } = await load(w.c.admin2);
    expect(wb.getWorksheet('Lists')!.getColumn(1).values.map(String)).toContain('ت T9 Waste bins');
  });

  it('AC4 explains the rules in Arabic and in English on the instructions sheet', async () => {
    const { wb } = await load(w.c.admin2);
    const text = wb.worksheets[1]!.getSheetValues().flat().map((v) => String(v ?? '')).join('\n');
    expect(text).toMatch(/[ء-ي]/);
    expect(text).toContain('Eastern Province');
    expect(text).toContain('CSV UTF-8 (Comma delimited)');
    expect(text).toContain('CSV (Comma delimited)');
    expect(text).toMatch(/500 MB/);
    expect(text).toMatch(/10 MB/);
    expect(text).toMatch(/photo_1/);
  });

  it('AC5 (automatic part) the sample rows saved as CSV import as 3 saved rows with the named sample photo', async () => {
    const { wb } = await load(w.c.admin2);
    const ws = wb.worksheets[0]!;
    const rows: string[][] = [];
    ws.eachRow((r) => rows.push(HEADER.map((_, i) => String(r.getCell(i + 1).value ?? ''))));
    const named = rows.find((r, i) => i > 0 && r[6] !== '')![6]!;
    const report = await runImport(w.t.app, {
      cookie: w.c.admin2, csv: Buffer.from(toCsv(rows), 'utf8'), photos: [{ name: named, data: await jpeg(), type: 'image/jpeg' }],
    });
    expect(report.counts).toMatchObject({ saved: 3, rejected: 0, duplicate: 0 });
    expect((await savedAssets()).filter((a) => a.photos === '1')).toHaveLength(1);
    expect(parse(toCsv(rows))).toHaveLength(4);
  });

  it('AC6 a Viewer gets 403 and a logged-out request gets 401; an administrator gets the file', async () => {
    expect((await fetchTemplate(w.c.viewer)).statusCode).toBe(403);
    expect((await fetchTemplate(undefined)).statusCode).toBe(401);
    expect((await fetchTemplate(w.c.admin)).statusCode).toBe(200);
    expect((await inject(w.t.app, 'POST', '/api/imports/template.xlsx', w.c.admin2, undefined)).status).toBe(405);
  });
});

describe('Excel template in English', () => {
  it('lists the English category and status names for an English user', async () => {
    await owner.query("UPDATE app_user SET language = 'en' WHERE id = $1", [w.admin2.id]);
    const { wb } = await load(w.c.admin2);
    const lists = wb.getWorksheet('Lists')!;
    expect(lists.getColumn(1).values.map(String)).toEqual(expect.arrayContaining(['Trees', 'Street lights']));
    expect(lists.getColumn(2).values.map(String)).toEqual(expect.arrayContaining(['Good condition', 'Needs maintenance', 'Out of service']));
    expect(wb.worksheets[0]!.name).toBe('Assets');
  });
});
