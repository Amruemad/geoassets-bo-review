import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { AppError, requestLang } from '../../core/errors';
import type { Guards } from '../../core/session';
import { isGeofenced } from '../assets/place';
import { boundariesLoaded } from '../boundaries/checks';
import { ImportRefusal, readCsv, type CsvRow } from './csv';
import { loadReport, reportCsv } from './report';
import { runImport } from './run';
import { buildTemplate } from './template';
import { receiveUpload, removeUpload } from './upload';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

// A whole-file refusal (US-034 AC7): code msg.import_file_invalid, with the reason as the one entry of `errors`.
const refusal = (r: ImportRefusal) =>
  new AppError(r.status, 'msg.import_file_invalid', { field: 'csv', errors: [{ field: 'csv', code: r.reason, params: r.params }] });

const asRefusal = (err: unknown): unknown => (err instanceof ImportRefusal ? refusal(err) : err);

const reportId = (raw: string): number => {
  if (!/^\d{1,15}$/.test(raw)) throw new AppError(404, 'msg.not_found');
  return Number(raw);
};

// CSV import API (US-033 to US-036, US-040, US-049, US-050). The upload reads the CSV and the photos, checks the whole
// file and answers 202 with the id of the job; the rows are then processed in the background and the page reads
// progress and the report from GET /api/imports/:id.
// The multipart parser is registered once, by registerAssets(), which must be called before this.
export function registerImports(app: FastifyInstance, { pool, guards }: Deps): void {
  const writers = { onRequest: guards.requireRole('admin', 'data_entry') };

  app.get('/api/imports/template.xlsx', writers, async (req, reply) => {
    const file = await buildTemplate(pool, requestLang(req));
    return reply
      .header('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      .header('content-disposition', 'attachment; filename="geoassets-import-template.xlsx"')
      .send(file);
  });

  app.post('/api/imports', writers, async (req, reply) => {
    const user = req.user!;
    if (!req.isMultipart()) throw refusal(new ImportRefusal('msg.import_reason_no_csv'));

    const upload = await receiveUpload(req).catch((err: unknown) => {
      throw asRefusal(err);
    });
    let started = false;
    try {
      let rows: CsvRow[];
      try {
        rows = readCsv(upload.csv);
      } catch (err) {
        throw asRefusal(err);
      }
      // A geofenced user can't be checked without district boundaries (Q-056): refuse before anything is saved.
      if (isGeofenced(user) && !(await boundariesLoaded(pool))) throw new AppError(503, 'msg.boundaries_unavailable');

      const job = await pool.query<{ id: string }>(
        'INSERT INTO import_job (user_id, file_name, counts) VALUES ($1, $2, $3) RETURNING id',
        [user.id, upload.csvName, JSON.stringify({ total: rows.length, processed: 0 })],
      );
      const jobId = Number(job.rows[0]!.id);
      started = true;
      // Not awaited: the rows run after the response, so no request time-out can stop a large import (US-050 AC2).
      void runImport({ pool, user, lang: requestLang(req), jobId, rows, upload, log: req.log });
      return reply.code(202).send({ import: { id: jobId, status: 'running', total: rows.length, processed: 0 } });
    } finally {
      if (!started) await removeUpload(upload.dir);
    }
  });

  app.get<{ Params: { id: string } }>('/api/imports/:id', writers, async (req) => {
    const report = await loadReport(pool, reportId(req.params.id), req.user!, requestLang(req));
    return { import: { ...report, all: undefined } };
  });

  app.get<{ Params: { id: string } }>('/api/imports/:id/report.csv', writers, async (req, reply) => {
    const lang = requestLang(req);
    const report = await loadReport(pool, reportId(req.params.id), req.user!, lang);
    return reply
      .header('content-type', 'text/csv; charset=utf-8')
      .header('content-disposition', `attachment; filename="import-report-${report.id}.csv"`)
      .send(reportCsv(report, lang));
  });
}
