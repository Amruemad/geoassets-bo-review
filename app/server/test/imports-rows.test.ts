import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { owner } from './helpers';
import { addCategory, historyOf, PT, seedAsset, startWorld, type World } from './assets-helpers';
import {
  csvText, endImportWorld, postImport, reasons, resetImportWorld, runImport, savedAssets, spot, utf8, windows1256, type Cells, type Report,
} from './imports-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endImportWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetImportWorld(ctx.t);
});

const base = (n: number, extra: Cells = {}): Cells => ({ name: `Asset ${n}`, category: 'Trees', status: 'good', ...spot(n), ...extra });
const run = (cookie: string, rows: Cells[]) => runImport(w.t.app, { cookie, csv: csvText(rows) });

describe('import a CSV and validate its rows (US-034)', () => {
  it('AC1 saves 5 valid rows with Arabic names, new asset numbers, the importer and no photo', async () => {
    const names = ['عمود ١', 'عمود ٢', 'أشجار الحديقة', 'لوحة إرشادية', 'شجرة النخيل'];
    const report = await run(w.c.de, names.map((name, i) => base(i, { name })));
    expect(report.counts).toMatchObject({ saved: 5, saved_nearby: 0, duplicate: 0, rejected: 0, no_photo: 5 });
    const saved = await savedAssets();
    expect(saved.map((a) => a.name)).toEqual(names);
    expect(new Set(saved.map((a) => a.asset_no)).size).toBe(5);
    expect(saved.every((a) => a.photos === '0')).toBe(true);
    const created = await owner.query('SELECT created_by, registered_at FROM asset ORDER BY id DESC LIMIT 5');
    expect(created.rows.every((r) => Number(r.created_by) === w.de.id)).toBe(true);
    expect(Math.abs(Date.now() - created.rows[0].registered_at.getTime())).toBeLessThan(60_000);
  });

  it('AC2 reads the same file without a BOM identically', async () => {
    const res = await runImport(w.t.app, { cookie: w.c.de, csv: utf8(csvText([base(1, { name: 'أشجار الحديقة' })]), false) });
    expect(res.counts.saved).toBe(1);
    expect((await savedAssets())[0]!.name).toBe('أشجار الحديقة');
  });

  it('AC3 reads a Windows-1256 file (Excel 2016 "CSV") character for character', async () => {
    const names = ['أشجار الحديقة', 'عمود إنارة 12', 'لوحة الإرشاد']; // Windows-1256 has no Arabic-Indic digits
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: windows1256(csvText(names.map((name, i) => base(i, { name, category: 'الأشجار' })))) });
    expect(report.counts.saved).toBe(3);
    expect((await savedAssets()).map((a) => a.name)).toEqual(names);
  });

  it('AC4 saves the valid rows and rejects the others with a reason each', async () => {
    const report = await run(w.c.de, [
      base(1), // row 2 valid
      base(2, { name: '' }), // 3
      base(3, { category: 'Bridges' }), // 4
      base(4, { status: 'Broken' }), // 5
      base(5, { latitude: 'abc' }), // 6
      base(6, { latitude: '24.7136', longitude: '46.6753' }), // 7 Riyadh
      base(7), // 8 valid
      base(8, { latitude: '50.0888', longitude: '26.4207' }), // 9 swapped
    ]);
    expect(report.counts).toMatchObject({ saved: 2, rejected: 6 });
    expect(reasons(report)).toEqual([
      '3:import.name_required', '4:import.unknown_category', '5:import.unknown_status',
      '6:import.invalid_latitude', '7:import.outside_province', '9:import.outside_province',
    ]);
    expect(report.rows.every((r) => r.result === 'rejected' && r.reason.length > 0)).toBe(true);
    expect(await savedAssets()).toHaveLength(2);
  });

  it('AC5 reads coordinates typed with Arabic-Indic digits', async () => {
    await run(w.c.de, [base(1, { latitude: '٢٦٫٤٢٠٧', longitude: '٥٠٫٠٨٨٨' })]);
    const [a] = await savedAssets();
    expect([a!.lat, a!.lng]).toEqual([26.4207, 50.0888]);
  });

  it('AC6 accepts the status as a label in either language or as a code, and the category in either language', async () => {
    const report = await run(w.c.de, [
      base(1, { status: 'يحتاج إلى صيانة', category: 'الأشجار' }),
      base(2, { status: 'Needs maintenance', category: 'Trees' }),
      base(3, { status: 'needs_maintenance', category: 'trees' }),
      base(4, { status: 'maint' }),
      base(5, { status: 'Out of service' }),
      base(6, { status: 'بحالة جيدة' }),
    ]);
    expect(report.counts.saved).toBe(6);
    expect((await savedAssets()).map((a) => a.status)).toEqual(['maint', 'maint', 'maint', 'maint', 'out', 'good']);
  });

  it('refuses an overlong name and notes with a reason, and reads empty coordinates as a missing location', async () => {
    const report = await run(w.c.de, [
      base(1, { name: 'x'.repeat(151) }),
      base(2, { notes: 'y'.repeat(1001) }),
      base(3, { longitude: '' }),
      base(4, { longitude: '181' }),
      base(5, { category: '' }),
      base(6, { status: '' }),
    ]);
    expect(reasons(report)).toEqual([
      '2:import.name_too_long', '3:import.notes_too_long', '4:import.location_required',
      '5:import.invalid_longitude', '6:import.category_required', '7:import.status_required',
    ]);
  });

  it('AC9 saves a name that looks like HTML as literal text', async () => {
    const report = await run(w.c.de, [base(1, { name: '<img src=x onerror=alert(1)>' })]);
    expect(report.counts.saved).toBe(1);
    expect((await savedAssets())[0]!.name).toBe('<img src=x onerror=alert(1)>');
  });

  it('AC10 writes a "Created by import" history entry for each saved row, with the importer', async () => {
    await run(w.c.de, [base(1), base(2)]);
    for (const a of await savedAssets()) {
      const h = await historyOf(Number(a.id));
      expect(h).toHaveLength(1);
      expect(h[0]).toMatchObject({ action: 'import', user_id: String(w.de.id) });
      expect(h[0]!.changes.name).toEqual({ old: null, new: a.name });
      expect(h[0]!.nearby_confirmed).toBeNull();
    }
  });

  it('a rejected row leaves no asset, no history and no photo behind', async () => {
    const before = await owner.query('SELECT (SELECT count(*) FROM asset) a, (SELECT count(*) FROM asset_history) h');
    await run(w.c.de, [base(1, { name: '' })]);
    const after = await owner.query('SELECT (SELECT count(*) FROM asset) a, (SELECT count(*) FROM asset_history) h');
    expect(after.rows[0]).toEqual(before.rows[0]);
  });

  it('keeps going after a rejected row and numbers rows with the header as row 1 (blank lines still count)', async () => {
    const text = csvText([base(1)]) + '\r\n\r\n' + csvText([base(2, { name: '' }), base(3)]).split('\r\n').slice(1).join('\r\n');
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: text });
    expect(report.counts).toMatchObject({ saved: 2, rejected: 1 });
    expect(reasons(report)).toEqual(['4:import.name_required']);
  });
});

describe('whole-file refusals (US-034 AC7, AC8)', () => {
  const refuse = async (csv: Buffer | string | null, reason: string, status = 422) => {
    const res = await postImport(w.t.app, { cookie: w.c.de, csv });
    expect(res.status, res.raw).toBe(status);
    expect(res.body.code).toBe('msg.import_file_invalid');
    expect(res.body.errors[0].code).toBe(reason);
    expect(res.body.errors[0].message.length).toBeGreaterThan(0);
    expect(await savedAssets()).toHaveLength(0);
    expect((await owner.query('SELECT count(*) n FROM import_job')).rows[0].n).toBe('0');
  };

  it('refuses a semicolon-separated file with the reason', () => refuse('name;category;status;latitude;longitude\r\nA;Trees;good;26.4;50.0', 'msg.import_reason_semicolon'));
  it('refuses a file without the latitude column', () => refuse('name,category,status,longitude\r\nA,Trees,good,50.0', 'msg.import_reason_missing_column'));
  it('refuses a header-only file', () => refuse('name,category,status,latitude,longitude', 'msg.import_reason_no_rows'));
  it('refuses 10,001 rows', async () => {
    const rows = Array.from({ length: 10_001 }, (_, i) => `A${i},Trees,good,26.4,50.0`);
    await refuse(['name,category,status,latitude,longitude', ...rows].join('\r\n'), 'msg.import_reason_too_many_rows');
  });
  it('refuses a CSV of 10,485,761 bytes with 413', () => refuse(Buffer.alloc(10 * 1024 * 1024 + 1, 0x20), 'msg.import_reason_too_large', 413));
  it('refuses a request with no CSV file', () => refuse(null, 'msg.import_reason_no_csv'));

  it('writes the refusal in the language of the user', async () => {
    await owner.query("UPDATE app_user SET language = 'en' WHERE id = $1", [w.de.id]);
    const res = await postImport(w.t.app, { cookie: w.c.de, csv: 'name;category' });
    expect(res.body.message).toMatch(/can't be imported/i);
    expect(res.body.errors[0].message).toMatch(/Comma delimited/);
  });

  it('answers 400 msg.upload_failed when the upload is cut short, and saves nothing (US-050 AC3)', async () => {
    const { multipart } = await import('./assets-helpers');
    const { payload, contentType } = multipart({}, [{ name: 'a.csv', data: Buffer.from(csvText([base(1), base(2)])), type: 'text/csv', field: 'csv' }]);
    const { inject } = await import('./assets-helpers');
    const res = await inject(w.t.app, 'POST', '/api/imports', w.c.de, payload.subarray(0, payload.length - 40), contentType);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('msg.upload_failed');
    expect(await savedAssets()).toHaveLength(0);
  });
});

describe('exact duplicates are skipped and near rows flagged (US-035)', () => {
  const lightsAtP: Cells = { name: 'Street light A', category: 'Street lights', status: 'good', latitude: '26.4207', longitude: '50.0888' };
  let existing: { id: number; asset_no: string };
  beforeEach(async () => {
    existing = await seedAsset(w.admin.id, { name: 'Street light A', category_id: w.lights, point: PT.p });
  });
  // The report lists only the rows that need a look, so a plain saved row has no entry: it shows as { result: 'saved' }.
  const one = async (row: Cells): Promise<Partial<Report['rows'][number]>> => {
    const report = await run(w.c.de, [row]);
    return report.rows[0] ?? { result: report.counts.saved === 1 ? 'saved' : 'none' };
  };

  it('AC1 skips the same category, place and name and names the existing asset', async () => {
    const r = await one(lightsAtP);
    expect(r).toMatchObject({ result: 'duplicate', reason_code: 'import.duplicate', asset_no: existing.asset_no });
    expect(r!.reason).toContain(existing.asset_no);
    expect(await savedAssets()).toHaveLength(1);
  });

  it('AC2 ignores case, status and notes', async () => {
    const r = await one({ ...lightsAtP, name: 'street light a', status: 'out', notes: 'other' });
    expect(r!.result).toBe('duplicate');
  });

  it('AC3 treats different spellings of an Arabic name as the same name', async () => {
    await seedAsset(w.admin.id, { name: 'أشجار الحديقة', category_id: w.trees, point: PT.khobar });
    const r = await one({ name: 'اشجار الحديقة', category: 'Trees', status: 'good', latitude: String(PT.khobar.lat), longitude: String(PT.khobar.lng) });
    expect(r!.result).toBe('duplicate');
  });

  it('AC4 ignores double spaces, Arabic-Indic digits and trailing spaces in the name', async () => {
    await seedAsset(w.admin.id, { name: 'عمود 12', category_id: w.lights, point: PT.inB });
    const r = await one({ name: 'عمود  ١٢ ', category: 'Street lights', status: 'good', latitude: String(PT.inB.lat), longitude: String(PT.inB.lng) });
    expect(r!.result).toBe('duplicate');
  });

  it('AC5 compares the stored 6-decimal place: 26.4207004 is a duplicate, 26.4207005 is not', async () => {
    expect((await one({ ...lightsAtP, latitude: '26.4207004' }))!.result).toBe('duplicate');
    const r = await one({ ...lightsAtP, latitude: '26.4207005' });
    expect(r).toMatchObject({ result: 'saved_nearby', reason_code: 'import.saved_nearby', nearby_asset_nos: [existing.asset_no] });
    expect(r!.reason).toContain(existing.asset_no);
  });

  it('AC6 saves a different name about 3 m away and flags it nearby; the history does not claim a confirmation', async () => {
    const report = await run(w.c.de, [{ ...lightsAtP, name: 'Street light B', latitude: String(PT.n03.lat) }]);
    expect(report.counts).toMatchObject({ saved: 0, saved_nearby: 1 });
    const mine = (await savedAssets()).find((a) => a.name === 'Street light B')!;
    expect((await historyOf(Number(mine.id)))[0]!.nearby_confirmed).toBeNull();
  });

  it('AC7 saves the same name and place in another category with no flag', async () => {
    expect((await one({ ...lightsAtP, category: 'Trees' }))!.result).toBe('saved');
  });

  it('AC8 ignores a soft-deleted asset', async () => {
    await owner.query('UPDATE asset SET deleted_at = now(), deleted_by = $2 WHERE id = $1', [existing.id, w.admin.id]);
    expect((await one(lightsAtP))!.result).toBe('saved');
  });

  it('AC9 reports a repeated row of the same file as a duplicate of the asset made from the first', async () => {
    const fresh = { name: 'New light', category: 'Street lights', status: 'good', latitude: String(PT.inB.lat), longitude: String(PT.inB.lng) };
    const report = await run(w.c.de, [fresh, fresh]);
    const first = (await savedAssets()).find((a) => a.name === 'New light')!;
    expect(report.counts).toMatchObject({ saved: 1, duplicate: 1 });
    expect(report.rows[0]).toMatchObject({ row: 3, result: 'duplicate', asset_no: first.asset_no });
  });

  it('AC10 flags a row about 3 m from an earlier row of the same file', async () => {
    const report = await run(w.c.de, [
      { name: 'Tree 1', category: 'Trees', status: 'good', latitude: '26.4', longitude: '50.12' },
      { name: 'Tree 2', category: 'Trees', status: 'good', latitude: '26.400027', longitude: '50.12' },
    ]);
    const first = (await savedAssets()).find((a) => a.name === 'Tree 1')!;
    expect(report.counts).toMatchObject({ saved: 1, saved_nearby: 1 });
    expect(report.rows[0]).toMatchObject({ row: 3, result: 'saved_nearby', nearby_asset_nos: [first.asset_no] });
  });

  it('AC11 saves a row about 12 m away with no flag', async () => {
    expect((await one({ ...lightsAtP, name: 'Street light C', latitude: String(PT.n12.lat) }))!.result).toBe('saved');
  });

  it('uses the nearby distance of the category: a point 20 m away is flagged when the radius is 25 m', async () => {
    const wide = await addCategory('T9 Wide', 25); // a category of its own: the seeded ones keep their radius for other tests
    await seedAsset(w.admin.id, { name: 'Wide A', category_id: wide, point: PT.p });
    const r = await one({ name: 'Wide B', category: 'T9 Wide', status: 'good', latitude: String(PT.n20.lat), longitude: String(PT.n20.lng) });
    expect(r!.result).toBe('saved_nearby');
  });
});

describe('geofencing applies to every row (US-040)', () => {
  const rows = (): Cells[] => [
    { name: 'B-OL', category: 'Trees', status: 'good', latitude: '26.40', longitude: '50.06' },
    { name: 'P', category: 'Trees', status: 'good', latitude: String(PT.p.lat), longitude: String(PT.p.lng) },
    { name: 'B-OLv', category: 'Trees', status: 'good', latitude: String(PT.vertexA.lat), longitude: String(PT.vertexA.lng) },
    { name: 'Al Khobar', category: 'Trees', status: 'good', latitude: String(PT.khobar.lat), longitude: String(PT.khobar.lng) },
  ];

  it('AC1 saves 3 rows for a geofenced user and rejects the one outside the districts', async () => {
    const report = await run(w.c.de2, rows());
    expect(report.counts).toMatchObject({ saved: 3, rejected: 1 });
    expect(report.rows[0]).toMatchObject({ row: 5, reason_code: 'import.outside_districts' });
    expect(report.rows[0]!.reason).toContain('العليا');
  });

  it('AC2 saves all 4 for an administrator', async () => {
    expect((await run(w.c.admin, rows())).counts.saved).toBe(4);
  });

  it('AC3 reports a Riyadh row as outside the province, not the districts', async () => {
    const report = await run(w.c.de2, [{ ...rows()[0]!, latitude: String(PT.riyadh.lat), longitude: String(PT.riyadh.lng) }]);
    expect(report.rows[0]!.reason_code).toBe('import.outside_province');
  });

  it('a user with two districts can import into both; geofencing off works anywhere', async () => {
    const both = await run(w.c.de3, [rows()[1]!, { ...rows()[1]!, name: 'in B', latitude: String(PT.inB.lat), longitude: String(PT.inB.lng) }]);
    expect(both.counts.saved).toBe(2);
    expect((await run(w.c.de, [rows()[3]!])).counts.saved).toBe(1);
  });

  it('refuses the whole import with 503 when a geofenced user imports and no district is loaded', async () => {
    await owner.query("DELETE FROM user_district WHERE boundary_id IN (SELECT id FROM boundary WHERE layer = 'district')");
    await owner.query("DELETE FROM boundary WHERE layer = 'district'");
    const res = await postImport(w.t.app, { cookie: w.c.de2, csv: csvText([base(1)]) });
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('msg.boundaries_unavailable');
    expect(await savedAssets()).toHaveLength(0);
  });
});

describe('the report counts', () => {
  it('US-050 AC1 shows saved, saved nearby, duplicate and rejected and lists only the non-plain rows', async () => {
    await seedAsset(w.admin.id, { name: 'Tree 1', category_id: w.trees, point: { lat: 26.4, lng: 50.12 } });
    const report = await run(w.c.de, [
      { name: 'T a', category: 'Trees', status: 'good', ...spot(1) },
      { name: 'T b', category: 'Trees', status: 'good', ...spot(2) },
      { name: 'T c', category: 'Trees', status: 'good', ...spot(3) },
      { name: 'T near', category: 'Trees', status: 'good', latitude: '26.400027', longitude: '50.12' },
      { name: 'Tree 1', category: 'Trees', status: 'good', latitude: '26.4', longitude: '50.12' },
      { name: '', category: 'Trees', status: 'good', ...spot(4) },
      { name: 'T x', category: 'Bridges', status: 'good', ...spot(5) },
    ]);
    expect(report).toMatchObject({ status: 'done', total: 7, processed: 7 });
    expect(report.counts).toMatchObject({ saved: 3, saved_nearby: 1, duplicate: 1, rejected: 2, unused_photos: 0 });
    expect(report.rows.map((r) => [r.row, r.result])).toEqual([[5, 'saved_nearby'], [6, 'duplicate'], [7, 'rejected'], [8, 'rejected']]);
  });

  it('writes reasons in the user language', async () => {
    await owner.query("UPDATE app_user SET language = 'en' WHERE id = $1", [w.de.id]);
    const report = await run(w.c.de, [base(1, { name: '' })]);
    expect(report.rows[0]!.reason).toBe('The name is required.');
    expect(report.rows[0]!.reason_code).toBe('import.name_required');
  });
});

