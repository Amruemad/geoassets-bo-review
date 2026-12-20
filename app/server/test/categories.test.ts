import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { call, cleanupTestData, createUser, loginAs, makeApp, owner, type TestApp } from './helpers';

let t: TestApp;
let admin: string, admin2: string, viewer: string;

const SEED = ['أعمدة الإنارة', 'الأشجار', 'اللوحات الإرشادية'];

// Test categories all have an English name starting with "T_" so cleanup never touches the seed.
async function cleanupCategories(): Promise<void> {
  await owner.query("DELETE FROM asset WHERE name LIKE 't\\_%'");
  await owner.query("DELETE FROM category WHERE name_en LIKE 'T\\_%' OR name_en LIKE 'Street lamps%'");
  await owner.query("UPDATE category SET name_en = 'Street lights', nearby_distance_m = 10 WHERE name_ar = 'أعمدة الإنارة'");
}

beforeAll(async () => {
  t = await makeApp();
});
afterAll(async () => {
  await cleanupCategories();
  await cleanupTestData();
  await t.close();
  await owner.end();
});
beforeEach(async () => {
  await cleanupCategories();
  await cleanupTestData();
  admin = await loginAs(t.app, await createUser({ role: 'admin' }));
  admin2 = await loginAs(t.app, await createUser({ role: 'admin' }));
  viewer = await loginAs(t.app, await createUser({ role: 'viewer' }));
});

const create = (body: Record<string, unknown>, cookie = admin2) => call(t.app, 'POST', '/api/categories', { cookie, body });
const valid = (over: Record<string, unknown> = {}) => ({ name_ar: 'ت_حاويات النفايات', name_en: 'T_Waste bins', nearby_distance_m: 10, ...over });
const rowCount = async () => Number((await owner.query('SELECT count(*) AS n FROM category')).rows[0].n);

async function addAsset(categoryId: number, deleted = false): Promise<void> {
  const { rows } = await owner.query('SELECT id FROM app_user ORDER BY id LIMIT 1');
  await owner.query(
    `INSERT INTO asset (name, category_id, status, location, created_by, deleted_at, deleted_by)
     VALUES ('t_asset', $1, 'good', ST_SetSRID(ST_MakePoint(50.1, 26.4), 4326), $2, $3, $4)`,
    [categoryId, rows[0].id, deleted ? new Date() : null, deleted ? rows[0].id : null],
  );
}

describe('US-028 view the categories', () => {
  it('AC1: a new installation lists the three seed categories, 10 m and 0 assets each', async () => {
    const res = await call(t.app, 'GET', '/api/categories', { cookie: admin2 });
    expect(res.status).toBe(200);
    const seed = res.body.categories.filter((c: { name_ar: string }) => SEED.includes(c.name_ar));
    expect(seed.map((c: { name_en: string }) => c.name_en).sort()).toEqual(['Guide signs', 'Street lights', 'Trees']);
    for (const c of seed) expect(c).toMatchObject({ nearby_distance_m: 10, asset_count: 0 });
  });

  it('AC2: the asset count leaves out soft-deleted assets', async () => {
    const id = (await create(valid())).body.category.id;
    for (let i = 0; i < 5; i++) await addAsset(id);
    await addAsset(id, true);
    const res = await call(t.app, 'GET', '/api/categories', { cookie: admin2 });
    expect(res.body.categories.find((c: { id: number }) => c.id === id).asset_count).toBe(5);
  });

  it('AC3: a viewer can read the list (names for filters); logged out gets 401 (TC-377)', async () => {
    expect((await call(t.app, 'GET', '/api/categories', { cookie: viewer })).status).toBe(200);
    expect((await call(t.app, 'GET', '/api/categories', { cookie: admin })).status).toBe(200);
    const anon = await call(t.app, 'GET', '/api/categories');
    expect(anon.status).toBe(401);
    expect(anon.body.code).toBe('msg.unauthorized');
  });
});

describe('US-029 add a category', () => {
  it('AC1: creates it and it appears in the list; an administrator may', async () => {
    const res = await create(valid());
    expect(res.status).toBe(201);
    expect(res.body.category).toMatchObject({ name_ar: 'ت_حاويات النفايات', name_en: 'T_Waste bins', nearby_distance_m: 10, asset_count: 0 });
    expect((await create(valid({ name_ar: 'ت_مقاعد', name_en: 'T_Benches' }), admin)).status).toBe(201);
    const list = await call(t.app, 'GET', '/api/categories', { cookie: viewer });
    expect(list.body.categories.map((c: { name_en: string }) => c.name_en)).toContain('T_Waste bins');
  });

  it('AC1: the distance defaults to 10 when it is not sent', async () => {
    const res = await create({ name_ar: 'ت_سلال', name_en: 'T_Baskets' });
    expect(res.status).toBe(201);
    expect(res.body.category.nearby_distance_m).toBe(10);
  });

  it('AC2: an empty or missing name in either language is msg.required and nothing is saved', async () => {
    const before = await rowCount();
    for (const [over, field] of [
      [{ name_en: '' }, 'name_en'], [{ name_ar: '   ' }, 'name_ar'], [{ name_en: undefined }, 'name_en'], [{ name_ar: 7 }, 'name_ar'],
    ] as const) {
      const res = await create(valid(over));
      expect(res.status, JSON.stringify(over)).toBe(422);
      expect(res.body).toMatchObject({ code: 'msg.required', field });
    }
    expect(await rowCount()).toBe(before);
  });

  it('AC2: 60 characters are saved, 61 are msg.max_length (60), counted as characters not bytes', async () => {
    expect((await create(valid({ name_en: 'T_' + 'a'.repeat(58) }))).status).toBe(201);
    expect((await create(valid({ name_ar: 'ع'.repeat(60), name_en: 'T_x' }))).status).toBe(201);
    const res = await create(valid({ name_ar: 'ب'.repeat(61), name_en: 'T_y' }));
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ code: 'msg.max_length', field: 'name_ar', params: { n: 60 } });
    const en = await create(valid({ name_en: 'T_' + 'b'.repeat(59) }));
    expect(en.body).toMatchObject({ code: 'msg.max_length', field: 'name_en', params: { n: 60 } });
  });

  it('AC3: distance 1 and 100 are saved; 0, 101, 2.5, text and empty are msg.distance_range', async () => {
    expect((await create(valid({ name_ar: 'ت_أ', name_en: 'T_a', nearby_distance_m: 1 }))).status).toBe(201);
    expect((await create(valid({ name_ar: 'ت_ب', name_en: 'T_b', nearby_distance_m: 100 }))).status).toBe(201);
    for (const bad of [0, 101, 2.5, -3, 'abc', '', null, '2.5', true]) {
      const res = await create(valid({ name_ar: 'ت_ج', name_en: 'T_c', nearby_distance_m: bad }));
      expect(res.status, String(bad)).toBe(422);
      expect(res.body).toMatchObject({ code: 'msg.distance_range', field: 'nearby_distance_m' });
    }
  });

  it('AC4: the same Arabic name without a hamza, or the English name in another case, is msg.category_exists', async () => {
    const before = await rowCount();
    const ar = await create(valid({ name_ar: 'الاشجار', name_en: 'T_Other' }));
    expect(ar.status).toBe(422);
    expect(ar.body).toMatchObject({ code: 'msg.category_exists', field: 'name_ar' });
    const en = await create(valid({ name_ar: 'ت_آخر', name_en: ' trees ' }));
    expect(en.status).toBe(422);
    expect(en.body).toMatchObject({ code: 'msg.category_exists', field: 'name_en' });
    expect(await rowCount()).toBe(before);
  });

  it('AC4: two creates at the same moment save one (the unique index decides)', async () => {
    const [a, b] = await Promise.all([create(valid()), create(valid())]);
    expect([a.status, b.status].sort()).toEqual([201, 422]);
    expect(await rowCount()).toBe(4);
  });

  it('AC5: a distance typed with Arabic-Indic digits saves as 15', async () => {
    const res = await create(valid({ nearby_distance_m: '١٥' }));
    expect(res.status).toBe(201);
    expect(res.body.category.nearby_distance_m).toBe(15);
  });

  it('AC6: markup in a name is stored and returned as literal text', async () => {
    const res = await create(valid({ name_en: 'T_<script>x</script>' }));
    expect(res.status).toBe(201);
    expect(res.body.category.name_en).toBe('T_<script>x</script>');
    expect(String(res.headers['content-type'])).toContain('application/json');
  });

  it('AC7: a viewer is 403 and nothing is saved; logged out is 401 (TC-378, TC-215)', async () => {
    const before = await rowCount();
    const v = await create(valid(), viewer);
    expect(v.status).toBe(403);
    expect(v.body.code).toBe('msg.forbidden');
    expect((await call(t.app, 'POST', '/api/categories', { body: valid() })).status).toBe(401);
    expect(await rowCount()).toBe(before);
  });

  it('answers in the language of the user, with the message key in code', async () => {
    const en = await loginAs(t.app, await createUser({ role: 'admin', language: 'en' }));
    const res = await create(valid({ name_en: '' }), en);
    expect(res.body.message).toBe('This field is required.');
    expect((await create(valid({ name_en: '' }))).body.message).toBe('هذا الحقل مطلوب.');
  });
});

describe('US-030 edit a category', () => {
  const edit = (id: number, body: Record<string, unknown>, cookie = admin2) => call(t.app, 'PUT', `/api/categories/${id}`, { cookie, body });

  it('AC1 and AC3: changes the distance and the names; the id and the assets stay', async () => {
    const id = (await create(valid())).body.category.id;
    await addAsset(id);
    const res = await edit(id, { name_ar: 'ت_حاويات', name_en: 'T_Bins', nearby_distance_m: 25 });
    expect(res.status).toBe(200);
    expect(res.body.category).toMatchObject({ id, name_ar: 'ت_حاويات', name_en: 'T_Bins', nearby_distance_m: 25, asset_count: 1 });
    const row = (await owner.query('SELECT category_id FROM asset WHERE name = $1', ['t_asset'])).rows[0];
    expect(Number(row.category_id)).toBe(id);
  });

  it('AC2: existing assets and the history are not changed', async () => {
    const id = (await create(valid())).body.category.id;
    await addAsset(id);
    const before = (await owner.query('SELECT count(*) AS n FROM asset_history')).rows[0].n;
    const snap = (await owner.query("SELECT * FROM asset WHERE name = 't_asset'")).rows;
    await edit(id, valid({ nearby_distance_m: 25 }));
    expect((await owner.query("SELECT * FROM asset WHERE name = 't_asset'")).rows).toEqual(snap);
    expect((await owner.query('SELECT count(*) AS n FROM asset_history')).rows[0].n).toBe(before);
  });

  it('keeps the distance when it is not sent', async () => {
    const id = (await create(valid({ nearby_distance_m: 40 }))).body.category.id;
    const res = await edit(id, { name_ar: 'ت_حاويات', name_en: 'T_Bins' });
    expect(res.body.category.nearby_distance_m).toBe(40);
  });

  it('saving a category with its own names again is not a duplicate', async () => {
    const id = (await create(valid())).body.category.id;
    expect((await edit(id, valid({ nearby_distance_m: 12 }))).status).toBe(200);
  });

  it('AC4: the same validation as create', async () => {
    const id = (await create(valid())).body.category.id;
    expect((await edit(id, valid({ name_en: '' }))).body).toMatchObject({ code: 'msg.required', field: 'name_en' });
    expect((await edit(id, valid({ name_ar: 'ب'.repeat(61) }))).body).toMatchObject({ code: 'msg.max_length', params: { n: 60 } });
    expect((await edit(id, valid({ nearby_distance_m: 101 }))).body.code).toBe('msg.distance_range');
    expect((await edit(id, valid({ nearby_distance_m: '٢٠' }))).body.category.nearby_distance_m).toBe(20);
    expect((await edit(id, valid({ name_ar: 'الاشجار' }))).body).toMatchObject({ code: 'msg.category_exists', field: 'name_ar' });
    expect((await edit(id, valid({ name_en: 'TREES' }))).body).toMatchObject({ code: 'msg.category_exists', field: 'name_en' });
  });

  it('an unknown or malformed id is 404 msg.category_not_found', async () => {
    for (const id of ['999999', 'abc', '1e3']) {
      const res = await call(t.app, 'PUT', `/api/categories/${id}`, { cookie: admin2, body: valid() });
      expect(res.status, id).toBe(404);
      expect(res.body.code).toBe('msg.category_not_found');
    }
  });

  it('AC5: a viewer is 403 and the row is unchanged; logged out is 401 (TC-379, TC-221)', async () => {
    const id = (await create(valid())).body.category.id;
    expect((await edit(id, valid({ nearby_distance_m: 50 }), viewer)).status).toBe(403);
    expect((await call(t.app, 'PUT', `/api/categories/${id}`, { body: valid() })).status).toBe(401);
    expect((await owner.query('SELECT nearby_distance_m FROM category WHERE id = $1', [id])).rows[0].nearby_distance_m).toBe(10);
    expect((await edit(id, valid({ nearby_distance_m: 50 }), admin)).status).toBe(200);
  });
});

describe('US-031 delete an unused category', () => {
  const del = (id: number, cookie = admin2) => call(t.app, 'DELETE', `/api/categories/${id}`, { cookie });

  it('AC1: an unused category is deleted and leaves the list', async () => {
    const id = (await create(valid())).body.category.id;
    expect((await del(id)).status).toBe(200);
    const list = await call(t.app, 'GET', '/api/categories', { cookie: admin2 });
    expect(list.body.categories.find((c: { id: number }) => c.id === id)).toBeUndefined();
  });

  it('AC2: a category with assets is refused with 409 msg.category_in_use showing the count', async () => {
    const id = (await create(valid())).body.category.id;
    for (let i = 0; i < 4; i++) await addAsset(id);
    const res = await del(id, await loginAs(t.app, await createUser({ role: 'admin', language: 'en' })));
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'msg.category_in_use', params: { count: 4 } });
    expect(res.body.message).toContain('4');
    expect(await rowCount()).toBe(4);
  });

  it('AC3: a soft-deleted asset still counts', async () => {
    const id = (await create(valid())).body.category.id;
    await addAsset(id, true);
    const res = await del(id);
    expect(res.status).toBe(409);
    expect(res.body.params).toEqual({ count: 1 });
  });

  it('an unknown id is 404 msg.category_not_found', async () => {
    expect((await del(999999)).body.code).toBe('msg.category_not_found');
  });

  it('AC4: a viewer is 403 and the category stays; logged out is 401 (TC-380, TC-226)', async () => {
    const id = (await create(valid())).body.category.id;
    expect((await del(id, viewer)).status).toBe(403);
    expect((await call(t.app, 'DELETE', `/api/categories/${id}`)).status).toBe(401);
    expect(await rowCount()).toBe(4);
    expect((await del(id, admin)).status).toBe(200);
  });
});
