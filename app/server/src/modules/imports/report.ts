import type pg from 'pg';
import { AppError } from '../../core/errors';
import { message, type Lang } from '../../core/messages';
import type { SessionUser } from '../../core/session';
import type { Counts, StoredRow } from './run';

type Db = Pick<pg.Pool, 'query'>;

export interface ReportRow {
  row: number;
  result: StoredRow['result'];
  reason_code: string;
  reason: string;
  asset_no: string | null;
  nearby_asset_nos: string[];
  name: string;
}

export interface ReportView {
  id: number;
  file_name: string;
  status: 'running' | 'done' | 'failed';
  started_at: Date;
  finished_at: Date | null;
  total: number;
  processed: number;
  counts: Omit<Counts, 'total' | 'processed'>;
  /** Only the rows that need a look: saved nearby, duplicate and rejected (US-050 AC1). */
  rows: ReportRow[];
  /** Every row, for the downloaded file. Not part of the JSON report. */
  all: ReportRow[];
}

// "import.name_required" is the code used by the stories and the page; its text is the message "msg.import_name_required".
const messageKey = (code: string) => `msg.${code.replace('.', '_')}`;

function toRow(r: StoredRow, lang: Lang): ReportRow {
  const assets = (r.result === 'duplicate' ? [r.asset_no ?? ''] : r.nearby_asset_nos).join(lang === 'en' ? ', ' : '، ');
  return {
    row: r.row,
    result: r.result,
    reason_code: r.reason,
    reason: message(messageKey(r.reason), lang, { ...r.params, assets }),
    asset_no: r.asset_no,
    nearby_asset_nos: r.nearby_asset_nos,
    name: r.name,
  };
}

// The report of one import, for the person who ran it or an administrator (D-080); anyone else gets 403.
export async function loadReport(db: Db, id: number, user: SessionUser, lang: Lang): Promise<ReportView> {
  const { rows } = await db.query<{
    id: string; user_id: string; file_name: string; started_at: Date; finished_at: Date | null;
    counts: Partial<Counts>; report: { rows?: StoredRow[]; failed?: boolean } | null;
  }>('SELECT id, user_id, file_name, started_at, finished_at, counts, report FROM import_job WHERE id = $1', [id]);
  const job = rows[0];
  if (!job) throw new AppError(404, 'msg.not_found');
  if (Number(job.user_id) !== user.id && user.role !== 'admin') throw new AppError(403, 'msg.forbidden');

  const c = job.counts;
  const all = (job.report?.rows ?? []).map((r) => toRow(r, lang));
  return {
    id: Number(job.id),
    file_name: job.file_name,
    status: job.finished_at === null ? 'running' : job.report?.failed ? 'failed' : 'done',
    started_at: job.started_at,
    finished_at: job.finished_at,
    total: c.total ?? 0,
    processed: c.processed ?? 0,
    counts: {
      saved: c.saved ?? 0, saved_nearby: c.saved_nearby ?? 0, duplicate: c.duplicate ?? 0,
      rejected: c.rejected ?? 0, no_photo: c.no_photo ?? 0, unused_photos: c.unused_photos ?? 0,
    },
    rows: all.filter((r) => r.result !== 'saved'),
    all,
  };
}

// A cell that starts with = + - or @ would run as a formula when the file is opened in Excel (US-036 AC3).
const cell = (value: string): string => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

// The report as a CSV in UTF-8 with a BOM, so that Excel 2016 shows the Arabic text correctly (US-036 AC1, AC2).
export function reportCsv(report: ReportView, lang: Lang): Buffer {
  const header = ['row', 'result', 'reason', 'asset_no', 'name'].map((k) => message(`msg.import_col_${k}`, lang));
  const lines = [header, ...report.all.map((r) => [
    String(r.row), message(`msg.import_result_${r.result}`, lang), r.reason, r.asset_no ?? '', r.name,
  ])];
  return Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(lines.map((l) => l.map(cell).join(',')).join('\r\n') + '\r\n', 'utf8')]);
}
