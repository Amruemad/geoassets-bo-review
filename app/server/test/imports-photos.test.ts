import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { owner } from './helpers';
import { jpeg, jpegOfSize, startWorld, type World } from './assets-helpers';
import {
  csvText, endImportWorld, filesIn, makeZip, postImport, resetImportWorld, runImport, savedAssets, spot, utf8, type Cells,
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
afterEach(() => {
  delete process.env.IMPORT_MAX_UPLOAD_BYTES;
});

const row = (n: number, extra: Cells = {}): Cells => ({ name: `Pole ${n}`, category: 'Street lights', status: 'good', ...spot(n), ...extra });
const up = (name: string, data: Buffer, type = 'image/jpeg') => ({ name, data, type });
const photoRows = async () => (await owner.query('SELECT asset_id, file_name, position FROM asset_photo ORDER BY id')).rows;

describe('import photos together with the CSV (US-049)', () => {
  it('AC1 attaches two uploaded images to the row and compresses them like manual uploads', async () => {
    const big = await jpeg(2400, 1800);
    const report = await runImport(w.t.app, {
      cookie: w.c.de,
      csv: csvText([row(1, { photo_1: 'pole12.jpg', photo_2: 'pole12b.png' })]),
      photos: [up('pole12.jpg', big), up('pole12b.png', await jpeg(300, 200, 'png'), 'image/png')],
    });
    expect(report.counts).toMatchObject({ saved: 1, no_photo: 0, unused_photos: 0 });
    const [a] = await savedAssets();
    expect(a!.photos).toBe('2');
    const stored = (await owner.query('SELECT width, height, position FROM asset_photo ORDER BY position')).rows;
    expect(stored.map((s) => s.position)).toEqual([1, 2]);
    expect(Math.max(stored[0].width, stored[0].height)).toBe(1600);
  });

  it('AC2 reads the same files from one ZIP, even inside a folder, and ignores the folder', async () => {
    const zip = makeZip([
      { name: 'survey/', data: Buffer.alloc(0) },
      { name: 'survey/pole12.jpg', data: await jpeg() },
      { name: 'survey/pole12b.png', data: await jpeg(100, 100, 'png') },
    ]);
    const report = await runImport(w.t.app, {
      cookie: w.c.de,
      csv: csvText([row(1, { photo_1: 'pole12.jpg', photo_2: 'pole12b.png' })]),
      photos: [up('survey.zip', zip, 'application/zip')],
    });
    expect(report.counts).toMatchObject({ saved: 1, unused_photos: 0 });
    expect((await savedAssets())[0]!.photos).toBe('2');
  });

  it('AC3 rejects a row that names a photo that was not uploaded, and still processes the other rows', async () => {
    const report = await runImport(w.t.app, {
      cookie: w.c.de,
      csv: csvText([row(1, { photo_1: 'missing.jpg' }), row(2, { photo_1: 'ok.jpg' })]),
      photos: [up('ok.jpg', await jpeg())],
    });
    expect(report.counts).toMatchObject({ saved: 1, rejected: 1 });
    expect(report.rows[0]).toMatchObject({ row: 2, reason_code: 'import.photo_missing' });
    expect((await savedAssets()).map((a) => a.name)).toEqual(['Pole 2']);
  });

  it('AC4 rejects a GIF, a text file named .jpg, and a photo of 10,485,761 bytes; accepts 10,485,760 bytes', async () => {
    const report = await runImport(w.t.app, {
      cookie: w.c.de,
      csv: csvText([
        row(1, { photo_1: 'pic.gif' }), row(2, { photo_1: 'fake.jpg' }), row(3, { photo_1: 'big.jpg' }), row(4, { photo_1: 'edge.jpg' }),
      ]),
      photos: [
        up('pic.gif', Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;', 'binary'), 'image/gif'),
        up('fake.jpg', Buffer.from('this is not an image')),
        up('big.jpg', await jpegOfSize(10 * 1024 * 1024 + 1)),
        up('edge.jpg', await jpegOfSize(10 * 1024 * 1024)),
      ],
    });
    expect(report.counts).toMatchObject({ saved: 1, rejected: 3 });
    expect(report.rows.map((r) => `${r.row}:${r.reason_code}`)).toEqual(['2:import.photo_type', '3:import.photo_type', '4:import.photo_size']);
    expect((await savedAssets())[0]!.name).toBe('Pole 4');
  });

  it('AC5 saves a row with no photo names and marks it "no photo"', async () => {
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: csvText([row(1)]) });
    expect(report.counts).toMatchObject({ saved: 1, no_photo: 1 });
  });

  it('AC6 matches names ignoring case; two rows naming one file get a copy each; an unnamed photo is counted as unused', async () => {
    const report = await runImport(w.t.app, {
      cookie: w.c.de,
      csv: csvText([row(1, { photo_1: 'POLE12.JPG' }), row(2, { photo_1: 'pole12.jpg' })]),
      photos: [up('pole12.jpg', await jpeg()), up('spare.jpg', await jpeg()), up('spare2.png', await jpeg(50, 50, 'png'))],
    });
    expect(report.counts).toMatchObject({ saved: 2, unused_photos: 2 });
    const photos = await photoRows();
    expect(photos).toHaveLength(2);
    expect(photos[0].file_name).not.toBe(photos[1].file_name);
    expect(photos[0].asset_id).not.toBe(photos[1].asset_id);
  });

  it('AC7 accepts a total upload exactly at the limit and refuses one byte more with 413', async () => {
    const csv = utf8(csvText([row(1, { photo_1: 'a.jpg' })]));
    const photo = await jpeg();
    process.env.IMPORT_MAX_UPLOAD_BYTES = String(csv.length + photo.length);
    const ok = await runImport(w.t.app, { cookie: w.c.de, csv, photos: [up('a.jpg', photo)] });
    expect(ok.counts.saved).toBe(1);
    process.env.IMPORT_MAX_UPLOAD_BYTES = String(csv.length + photo.length - 1);
    const res = await postImport(w.t.app, { cookie: w.c.de, csv, photos: [up('a.jpg', photo)] });
    expect(res.status).toBe(413);
    expect(res.body.code).toBe('msg.import_file_invalid');
    expect(res.body.errors[0].code).toBe('msg.import_reason_upload_too_large');
    expect(await savedAssets()).toHaveLength(1);
  });

  it('AC8 rejects a row outside the province or the districts for its location and stores none of its photos', async () => {
    const before = filesIn(ctx.photos.dir).length;
    const photo = await jpeg();
    const report = await runImport(w.t.app, {
      cookie: w.c.de2,
      csv: csvText([
        row(1, { latitude: '24.7136', longitude: '46.6753', photo_1: 'a.jpg' }),
        row(2, { latitude: '26.2794', longitude: '50.198', photo_1: 'a.jpg' }),
      ]),
      photos: [up('a.jpg', photo)],
    });
    expect(report.rows.map((r) => r.reason_code)).toEqual(['import.outside_province', 'import.outside_districts']);
    expect(filesIn(ctx.photos.dir).length).toBe(before);
    expect(await photoRows()).toHaveLength(0);
  });

  it('puts a rejected row first when its location is wrong even if its photo is also missing (form order)', async () => {
    const report = await runImport(w.t.app, { cookie: w.c.de, csv: csvText([row(1, { latitude: '24.7136', longitude: '46.6753', photo_1: 'nope.jpg' })]) });
    expect(report.rows[0]!.reason_code).toBe('import.outside_province');
  });

  it('refuses a ZIP with an entry that points outside its folder (../ or a drive path), and writes nothing', async () => {
    const before = filesIn(ctx.photos.dir).length;
    for (const name of ['../../evil.jpg', 'C:\\evil.jpg', '/etc/evil.jpg']) {
      const zip = makeZip([{ name: 'ok.jpg', data: await jpeg() }, { name, data: await jpeg() }]);
      const res = await postImport(w.t.app, {
        cookie: w.c.de, csv: csvText([row(1, { photo_1: 'ok.jpg' })]), photos: [up('s.zip', zip, 'application/zip')],
      });
      expect(res.status, name).toBe(422);
      expect(res.body.errors[0].code).toBe('msg.import_reason_zip_invalid');
    }
    expect(await savedAssets()).toHaveLength(0);
    expect(filesIn(ctx.photos.dir).length).toBe(before);
  });

  it('reads a ZIP whose folders use backslashes, and stores files under random names only', async () => {
    const zip = makeZip([{ name: 'survey\\pole.jpg', data: await jpeg() }]);
    const report = await runImport(w.t.app, {
      cookie: w.c.de, csv: csvText([row(1, { photo_1: 'pole.jpg' })]), photos: [up('s.zip', zip, 'application/zip')],
    });
    expect(report.counts.saved).toBe(1);
    for (const p of await photoRows()) expect(p.file_name).toMatch(/^[0-9a-f-]{36}\.jpg$/);
  });

  it('a damaged ZIP is refused as a whole file', async () => {
    const res = await postImport(w.t.app, {
      cookie: w.c.de,
      csv: csvText([row(1, { photo_1: 'a.jpg' })]),
      photos: [up('broken.zip', Buffer.concat([Buffer.from('PK\x03\x04'), Buffer.alloc(40, 1)]), 'application/zip')],
    });
    expect(res.status).toBe(422);
    expect(res.body.errors[0].code).toBe('msg.import_reason_zip_invalid');
    expect(await savedAssets()).toHaveLength(0);
  });
});
