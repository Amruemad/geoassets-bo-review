import { parse } from 'csv-parse/sync';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { owner } from './helpers';
import { inject, startWorld, type World } from './assets-helpers';
import { csvText, endImportWorld, getReport, postImport, resetImportWorld, runImport, savedAssets, spot, type Cells } from './imports-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endImportWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetImportWorld(ctx.t);
});

const row = (n: number, extra: Cells = {}): Cells => ({ name: `Asset ${n}`, category: 'Trees', status: 'good', ...spot(n), ...extra });
const jobs = async () => Number((await owner.query('SELECT count(*) n FROM import_job')).rows[0].n);

describe('who can import (role-permissions matrix, US-034 AC11)', () => {
  it('a Data Entry user and an administrator can import', async () => {
    expect((await runImport(w.t.app, { cookie: w.c.de, csv: csvText([row(1)]) })).counts.saved).toBe(1);
    expect((await runImport(w.t.app, { cookie: w.c.admin, csv: csvText([row(2)]) })).counts.saved).toBe(1);
  });

  it('a Viewer gets 403, a logged-out request gets 401, and nothing is saved or recorded', async () => {
    const viewer = await postImport(w.t.app, { cookie: w.c.viewer, csv: csvText([row(1)]) });
    expect(viewer.status).toBe(403);
    expect(viewer.body.code).toBe('msg.forbidden');
    const anon = await postImport(w.t.app, { cookie: undefined, csv: csvText([row(1)]) });
    expect(anon.status).toBe(401);
    expect(await savedAssets()).toHaveLength(0);
    expect(await jobs()).toBe(0);
    expect((await owner.query('SELECT count(*) n FROM asset_history WHERE user_id = $1', [w.viewer.id])).rows[0].n).toBe('0');
  });

  it('refuses a request from another origin (D-083)', async () => {
    const res = await ctx.t.app.inject({ method: 'POST', url: '/api/imports', headers: { host: 'app.test', origin: 'http://evil.test', cookie: w.c.de } });
    expect(res.statusCode).toBe(403);
  });

  it('refuses other methods on the import routes with 405', async () => {
    expect((await inject(w.t.app, 'DELETE', '/api/imports', w.c.admin, undefined)).status).toBe(405);
  });
});

describe('who can open a report (US-050 AC4, AC5)', () => {
  it('the importer and an administrator can; another Data Entry user, a Viewer and a logged-out request cannot', async () => {
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: csvText([row(1)]) });
    expect((await getReport(w.t.app, w.c.de, report.id)).status).toBe(200);
    expect((await getReport(w.t.app, w.c.admin, report.id)).status).toBe(200);
    const other = await getReport(w.t.app, w.c.de2, report.id);
    expect(other.status).toBe(403);
    expect(other.body.code).toBe('msg.forbidden');
    expect((await getReport(w.t.app, w.c.viewer, report.id)).status).toBe(403);
    expect((await getReport(w.t.app, undefined, report.id)).status).toBe(401);
  });

  it('answers 404 for an id that does not exist or is not a number', async () => {
    expect((await getReport(w.t.app, w.c.admin, 999999999)).status).toBe(404);
    expect((await getReport(w.t.app, w.c.admin, 'abc')).status).toBe(404);
    expect((await getReport(w.t.app, w.c.admin, '1;DROP TABLE asset')).status).toBe(404);
  });

  it('a Data Entry user gets 403, not 404, for an existing report of someone else, so nothing about it is shown', async () => {
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: csvText([row(1, { name: '' })]) });
    const other = await getReport(w.t.app, w.c.de2, report.id);
    expect(other.status).toBe(403);
    expect(other.raw).not.toContain('Asset');
  });
});

describe('download the report (US-036)', () => {
  const download = (cookie: string | undefined, id: number) => ctx.t.app.inject({ method: 'GET', url: `/api/imports/${id}/report.csv`, headers: { host: 'app.test', ...(cookie ? { cookie } : {}) } });

  it('AC1 is a UTF-8 CSV with a BOM that lists every row, with the asset number on saved rows', async () => {
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: csvText([row(1), row(2, { name: '' }), row(3, { category: 'Bridges' })]) });
    const res = await download(w.c.de, report.id);
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/^text\/csv; charset=utf-8/);
    expect(String(res.headers['content-disposition'])).toContain('attachment');
    const bytes = res.rawPayload;
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const records: string[][] = parse(bytes.toString('utf8'), { bom: true });
    expect(records[0]).toEqual(['رقم الصف', 'النتيجة', 'السبب', 'رقم الأصل', 'الاسم']);
    expect(records.map((r) => r[0])).toEqual(['رقم الصف', '2', '3', '4']);
    const [a] = await savedAssets();
    expect(records[1]![3]).toBe(a!.asset_no);
    expect(records[2]![3]).toBe('');
    expect(records[2]![2]).toMatch(/[ء-ي]/); // Arabic reason, readable (AC2)
  });

  it('writes the header in English for an English user', async () => {
    await owner.query("UPDATE app_user SET language = 'en' WHERE id = $1", [w.de.id]);
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: csvText([row(1)]) });
    const records: string[][] = parse((await download(w.c.de, report.id)).rawPayload.toString('utf8'), { bom: true });
    expect(records[0]).toEqual(['Row number', 'Result', 'Reason', 'Asset number', 'Name']);
  });

  it('AC3 starts a cell that begins with = + - or @ with an apostrophe', async () => {
    const names = ['=HYPERLINK("x")', '+1', '-1', '@SUM(A1)'];
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: csvText(names.map((name, i) => row(i, { name, category: 'Bridges' }))) });
    const records: string[][] = parse((await download(w.c.de, report.id)).rawPayload.toString('utf8'), { bom: true });
    expect(records.slice(1).map((r) => r[4])).toEqual(names.map((n) => `'${n}`));
  });

  it('AC4 the importer and an administrator can download it; another user, a Viewer and a logged-out request cannot', async () => {
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: csvText([row(1)]) });
    expect((await download(w.c.de, report.id)).statusCode).toBe(200);
    expect((await download(w.c.admin, report.id)).statusCode).toBe(200);
    expect((await download(w.c.de2, report.id)).statusCode).toBe(403);
    expect((await download(w.c.viewer, report.id)).statusCode).toBe(403);
    expect((await download(undefined, report.id)).statusCode).toBe(401);
    expect((await download(w.c.admin, 999999999)).statusCode).toBe(404);
  });
});

describe('progress and bad requests (US-050)', () => {
  it('AC2 answers at once with the total, and the report shows progress until it is done', async () => {
    const rows = Array.from({ length: 150 }, (_, i) => row(i, { name: `Asset ${i}`, latitude: (26.3 + i * 0.0003).toFixed(6), longitude: '50.2' }));
    const res = await postImport(w.t.app, { cookie: w.c.de, csv: csvText(rows) });
    expect(res.status).toBe(202);
    expect(res.body.import).toMatchObject({ status: 'running', total: 150, processed: 0 });
    let last = 0;
    for (let i = 0; i < 400; i++) {
      const r = await getReport(w.t.app, w.c.de, res.body.import.id);
      expect(r.body.import.total).toBe(150);
      expect(r.body.import.processed).toBeGreaterThanOrEqual(last);
      last = r.body.import.processed;
      if (r.body.import.status === 'done') break;
      expect(r.body.import.status).toBe('running');
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    expect(last).toBe(150);
  });

  it('refuses a request that is not a file upload', async () => {
    const res = await inject(w.t.app, 'POST', '/api/imports', w.c.de, { csv: 'name' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('msg.import_file_invalid');
  });
});
