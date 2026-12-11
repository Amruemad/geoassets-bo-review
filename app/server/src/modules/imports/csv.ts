import { parse } from 'csv-parse/sync';
import iconv from 'iconv-lite';

export const MAX_ROWS = 10_000; // D-048
export const MAX_CSV_BYTES = 10 * 1024 * 1024; // D-048

export const REQUIRED_COLUMNS = ['name', 'category', 'status', 'latitude', 'longitude'] as const;
export const OPTIONAL_COLUMNS = ['notes', 'photo_1', 'photo_2', 'photo_3'] as const;
const KNOWN = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS];

export type CsvCells = Record<(typeof KNOWN)[number], string>;

export interface CsvRow {
  /** The row number as the user sees it in Excel: the header is row 1. */
  row: number;
  cells: CsvCells;
}

// The whole file is refused (US-034 AC7). `reason` is a message key; the route shows it next to msg.import_file_invalid.
export class ImportRefusal extends Error {
  constructor(
    readonly reason: string,
    readonly params: Record<string, string | number> = {},
    readonly status = 422,
  ) {
    super(reason);
  }
}

// UTF-8 with or without a BOM; a file that is not valid UTF-8 is read as Windows-1256, which is what
// Excel 2016 writes for plain "CSV (Comma delimited)" with Arabic text (D-048).
function decode(buf: Buffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return iconv.decode(buf, 'windows-1256');
  }
}

const isBlank = (record: string[]) => record.every((c) => c.trim() === '');

// Reads the CSV by header name (any order, extra columns ignored, values trimmed, blank lines ignored, D-057).
export function readCsv(buf: Buffer): CsvRow[] {
  if (buf.length > MAX_CSV_BYTES) throw new ImportRefusal('msg.import_reason_too_large', {}, 413);

  let records: string[][];
  try {
    records = parse(decode(buf), { bom: true, relax_column_count: true, skip_empty_lines: false, trim: true });
  } catch {
    throw new ImportRefusal('msg.import_reason_unreadable');
  }

  const headerAt = records.findIndex((r) => !isBlank(r));
  if (headerAt === -1) throw new ImportRefusal('msg.import_reason_no_rows');
  const header = records[headerAt]!.map((h) => h.trim().toLowerCase());
  if (header.length === 1 && header[0]!.includes(';')) throw new ImportRefusal('msg.import_reason_semicolon');

  const index = new Map<string, number>();
  header.forEach((h, i) => {
    if (!index.has(h)) index.set(h, i);
  });
  for (const column of REQUIRED_COLUMNS) {
    if (!index.has(column)) throw new ImportRefusal('msg.import_reason_missing_column', { column });
  }

  const rows: CsvRow[] = [];
  for (let i = headerAt + 1; i < records.length; i++) {
    const record = records[i]!;
    if (isBlank(record)) continue;
    if (rows.length === MAX_ROWS) throw new ImportRefusal('msg.import_reason_too_many_rows', { n: MAX_ROWS });
    const cells = {} as CsvCells;
    for (const column of KNOWN) {
      const at = index.get(column);
      cells[column] = at === undefined ? '' : (record[at] ?? '').trim();
    }
    rows.push({ row: i + 1, cells });
  }
  if (rows.length === 0) throw new ImportRefusal('msg.import_reason_no_rows');
  return rows;
}
