import ExcelJS from 'exceljs';
import type pg from 'pg';
import { message, type Lang } from '../../core/messages';

type Db = Pick<pg.Pool, 'query'>;

export const TEMPLATE_HEADER = ['name', 'category', 'status', 'latitude', 'longitude', 'notes', 'photo_1', 'photo_2', 'photo_3'];
const SAMPLE_PHOTO = 'street-light-01.jpg';
// Three places inside the Eastern Province: Dammam, Al Khobar and Dhahran.
const SAMPLES = [
  { key: 'light', status: 'good', latitude: 26.4207, longitude: 50.0888, photo: SAMPLE_PHOTO },
  { key: 'tree', status: 'maint', latitude: 26.2794, longitude: 50.2083, photo: '' },
  { key: 'sign', status: 'good', latitude: 26.2361, longitude: 50.1393, photo: '' },
] as const;
const HELP = ['required', 'values', 'province', 'duplicates', 'photos', 'save', 'limits'] as const;
const ROWS = 10_000; // the largest import (D-048): the drop-downs cover every row a user can fill
const LISTS = 'Lists';

// The Excel template (US-033, D-018): a plain .xlsx for Excel 2016. A data sheet with the header, three sample rows
// and drop-down lists, an instructions sheet in Arabic and English, and a hidden sheet that holds the lists. The lists
// are the current categories, so a category added today is in the template downloaded today. No formulas are used.
export async function buildTemplate(db: Db, lang: Lang): Promise<Buffer> {
  const { rows } = await db.query<{ name_ar: string; name_en: string }>('SELECT name_ar, name_en FROM category ORDER BY id');
  const categories = rows.map((r) => (lang === 'en' ? r.name_en : r.name_ar));
  const statuses = (['good', 'maint', 'out'] as const).map((s) => message(`msg.import_status_${s}`, lang));

  const wb = new ExcelJS.Workbook();
  const data = wb.addWorksheet(message('msg.import_sheet_data', lang), { views: [{ state: 'frozen', ySplit: 1, rightToLeft: lang === 'ar' }] });
  const help = wb.addWorksheet(message('msg.import_sheet_help', lang), { views: [{ rightToLeft: lang === 'ar' }] });
  const lists = wb.addWorksheet(LISTS, { state: 'hidden' });

  data.columns = TEMPLATE_HEADER.map((h) => ({ header: h, key: h, width: h === 'name' || h === 'notes' ? 34 : h.startsWith('photo') ? 22 : 16 }));
  data.getRow(1).font = { bold: true };
  SAMPLES.forEach((s, i) => {
    data.addRow([
      message(`msg.import_sample_${s.key}`, lang), categories[i % Math.max(categories.length, 1)] ?? '', message(`msg.import_status_${s.status}`, lang),
      s.latitude, s.longitude, '', s.photo, '', '',
    ]);
  });
  // Coordinates are numbers with 6 decimals; names and photo names stay text.
  data.getColumn('latitude').numFmt = '0.000000';
  data.getColumn('longitude').numFmt = '0.000000';

  lists.addRow(['category', 'status']);
  for (let i = 0; i < Math.max(categories.length, statuses.length); i++) lists.addRow([categories[i] ?? null, statuses[i] ?? null]);
  // "warning", not "stop": the import also accepts the name in the other language and the stored codes.
  // exceljs has this API but its typings do not declare it.
  const validations = (data as unknown as { dataValidations: { add(range: string, rule: object): void } }).dataValidations;
  validations.add(`B2:B${ROWS + 1}`, {
    type: 'list', allowBlank: true, showErrorMessage: true, errorStyle: 'warning',
    formulae: [`${LISTS}!$A$2:$A$${Math.max(categories.length, 1) + 1}`],
  });
  validations.add(`C2:C${ROWS + 1}`, {
    type: 'list', allowBlank: true, showErrorMessage: true, errorStyle: 'warning',
    formulae: [`${LISTS}!$B$2:$B$4`],
  });

  help.columns = [{ width: 70 }, { width: 70 }];
  const title = help.addRow([message('msg.import_help_title', 'en'), message('msg.import_help_title', 'ar')]);
  title.font = { bold: true, size: 14 };
  for (const key of HELP) help.addRow([message(`msg.import_help_${key}`, 'en'), message(`msg.import_help_${key}`, 'ar')]);
  help.eachRow((r) => {
    r.getCell(1).alignment = { wrapText: true, vertical: 'top', horizontal: 'left', readingOrder: 'ltr' };
    r.getCell(2).alignment = { wrapText: true, vertical: 'top', horizontal: 'right', readingOrder: 'rtl' };
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}
