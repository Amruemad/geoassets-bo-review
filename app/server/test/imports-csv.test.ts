import iconv from 'iconv-lite';
import { describe, expect, it } from 'vitest';
import { ImportRefusal, MAX_CSV_BYTES, MAX_ROWS, readCsv } from '../src/modules/imports/csv';

const HEADER = 'name,category,status,latitude,longitude,notes,photo_1,photo_2,photo_3';
const ROW = (n: number) => `Asset ${n},Trees,good,26.4207,50.0888,,,,`;
const csv = (...lines: string[]) => Buffer.from(lines.join('\r\n'), 'utf8');

function refusal(fn: () => unknown): ImportRefusal {
  try {
    fn();
  } catch (e) {
    if (e instanceof ImportRefusal) return e;
    throw e;
  }
  throw new Error('expected the file to be refused');
}

describe('CSV reader (US-034, D-048, D-057)', () => {
  it('reads rows by header name; the header is row 1, so the first data row is row 2', () => {
    const rows = readCsv(csv(HEADER, ROW(1), ROW(2)));
    expect(rows.map((r) => r.row)).toEqual([2, 3]);
    expect(rows[0]!.cells.name).toBe('Asset 1');
    expect(rows[0]!.cells.latitude).toBe('26.4207');
  });

  it('reads a UTF-8 file with and without a BOM identically (AC1, AC2)', () => {
    const body = csv(HEADER, 'عمود الإنارة,Trees,good,26.4207,50.0888,,,,');
    const withBom = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), body]);
    expect(readCsv(withBom)[0]!.cells.name).toBe('عمود الإنارة');
    expect(readCsv(body)[0]!.cells.name).toBe('عمود الإنارة');
  });

  it('falls back to Windows-1256 when the file is not valid UTF-8 (AC3, D-048)', () => {
    const body = iconv.encode([HEADER, 'أشجار الحديقة,الأشجار,good,26.4207,50.0888,,,,'].join('\r\n'), 'windows-1256');
    const rows = readCsv(body);
    expect(rows[0]!.cells.name).toBe('أشجار الحديقة');
    expect(rows[0]!.cells.category).toBe('الأشجار');
  });

  it('matches columns by name in any order, ignores extra columns, blank lines and spaces, and trims values (AC8)', () => {
    const rows = readCsv(csv(
      'Longitude, latitude ,remarks,name,status,category',
      ' 50.0888 ,26.4207,x, Tree one ,good,Trees',
      '',
      ',,,,,',
      '50.1,26.5,y,Tree two,out,Trees',
    ));
    expect(rows.map((r) => r.row)).toEqual([2, 5]);
    expect(rows[0]!.cells).toMatchObject({ name: 'Tree one', longitude: '50.0888', latitude: '26.4207' });
    expect((rows[0]!.cells as Record<string, string>).remarks).toBeUndefined();
    expect(rows[0]!.cells.notes).toBe('');
  });

  it('reads quoted commas and quoted line breaks as one value (AC8, RFC 4180)', () => {
    const rows = readCsv(csv(HEADER, 'A,Trees,good,26.4,50.0,"a, b",,,', 'B,Trees,good,26.4,50.0,"line one\r\nline two",,,'));
    expect(rows[0]!.cells.notes).toBe('a, b');
    expect(rows[1]!.cells.notes).toBe('line one\r\nline two');
    expect(rows[1]!.row).toBe(3);
  });

  it('refuses a semicolon-separated file and says how to save as CSV (AC7, AC8)', () => {
    const e = refusal(() => readCsv(csv('name;category;status;latitude;longitude', 'A;Trees;good;26.4;50.0')));
    expect(e.reason).toBe('msg.import_reason_semicolon');
  });

  it('refuses a file without a required column, naming it (AC7)', () => {
    const e = refusal(() => readCsv(csv('name,category,status,longitude', 'A,Trees,good,50.0')));
    expect(e.reason).toBe('msg.import_reason_missing_column');
    expect(e.params).toEqual({ column: 'latitude' });
  });

  it('refuses a header-only file and an empty file (AC7)', () => {
    expect(refusal(() => readCsv(csv(HEADER))).reason).toBe('msg.import_reason_no_rows');
    expect(refusal(() => readCsv(Buffer.alloc(0))).reason).toBe('msg.import_reason_no_rows');
  });

  it('accepts 10,000 data rows and refuses 10,001 (AC7)', () => {
    const lines = (n: number) => [HEADER, ...Array.from({ length: n }, (_, i) => ROW(i))];
    expect(MAX_ROWS).toBe(10_000);
    expect(readCsv(csv(...lines(10_000)))).toHaveLength(10_000);
    const e = refusal(() => readCsv(csv(...lines(10_001))));
    expect(e.reason).toBe('msg.import_reason_too_many_rows');
  });

  it('refuses a file of 10,485,761 bytes and accepts one of 10,485,760 (AC7)', () => {
    expect(MAX_CSV_BYTES).toBe(10_485_760);
    const base = csv(HEADER, ROW(1));
    const pad = (size: number) => Buffer.concat([base, Buffer.from('\r\n'), Buffer.alloc(size - base.length - 2, 0x20)]);
    expect(readCsv(pad(MAX_CSV_BYTES))).toHaveLength(1);
    expect(refusal(() => readCsv(pad(MAX_CSV_BYTES + 1))).reason).toBe('msg.import_reason_too_large');
  });

  it('refuses a file whose quotes are broken, instead of failing with a raw error', () => {
    const e = refusal(() => readCsv(csv(HEADER, 'A,"Trees,good,26.4,50.0,,,,')));
    expect(e.reason).toBe('msg.import_reason_unreadable');
  });
});
