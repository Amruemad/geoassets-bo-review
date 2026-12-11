import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { api, ApiError, type ApiFieldError } from '../../api';
import { Icon } from '../../components/Icon';
import { useT } from '../../useT';
import { formatDateTime } from '../assets/dates';
import { uploadImport } from './upload';
import './import.css';

// GET /api/imports/:id (docs/04-implementation/TASK-013-import-notes.md).
interface ReportRow {
  row: number;
  result: 'saved' | 'saved_nearby' | 'duplicate' | 'rejected';
  reason: string;
  asset_no: string | null;
}
interface Job {
  id: number;
  file_name: string;
  status: 'running' | 'done' | 'failed';
  finished_at: string | null;
  total: number;
  processed: number;
  counts: { saved: number; saved_nearby: number; duplicate: number; rejected: number; unused_photos: number };
  rows: ReportRow[];
}

type Step = 'choose' | 'uploading' | 'processing' | 'report';
type Problem = { kind: 'file'; reason?: ApiFieldError } | { kind: 'code'; code: string; params?: Record<string, string | number> } | { kind: 'interrupted' };

const MAX_TOTAL = 500 * 1024 * 1024; // D-055: the CSV and all photos together
const toMb = (bytes: number): number => Math.round((bytes / (1024 * 1024)) * 10) / 10;

// How often the page asks for the progress of the running import. A setting (not a constant) so that a test can shorten it.
export const pollSettings = { ms: 1000 };

const RESULT: Record<ReportRow['result'], { label: string; icon: string; tone: string }> = {
  saved: { label: 'import.saved', icon: 'ph-check', tone: 'ok' },
  saved_nearby: { label: 'import.saved_nearby_label', icon: 'ph-map-pin', tone: 'nb' },
  duplicate: { label: 'import.duplicate_label', icon: 'ph-stack', tone: 'dp' },
  rejected: { label: 'import.rejected', icon: 'ph-x-circle', tone: 'rj' },
};

// Screen 09 (US-033 to US-036, US-040, US-049, US-050). Roles are decided by the shell and the server: Viewer has
// no access; a geofenced Data Entry user's rows outside their districts come back as rejected rows in the report.
export function ImportPage() {
  const { t, lang, errorText } = useT();
  const [csv, setCsv] = useState<File | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [step, setStep] = useState<Step>('choose');
  const [percent, setPercent] = useState(0);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [jobId, setJobId] = useState<number | null>(null);
  const [job, setJob] = useState<Job | null>(null);

  const totalBytes = (csv?.size ?? 0) + photos.reduce((sum, f) => sum + f.size, 0);
  const tooBig = totalBytes > MAX_TOTAL;

  const reset = () => {
    setCsv(null);
    setPhotos([]);
    setStep('choose');
    setProblem(null);
    setJobId(null);
    setJob(null);
    setPercent(0);
  };

  async function start() {
    if (!csv || tooBig) return;
    const form = new FormData();
    form.append('csv', csv);
    for (const f of photos) form.append('photos', f);
    setProblem(null);
    setPercent(0);
    setStep('uploading');
    try {
      const { status, json } = await uploadImport(form, setPercent);
      if (status === 202) {
        setJobId(Number((json.import as { id: number }).id));
        setJob(null);
        setStep('processing');
        return;
      }
      const code = typeof json.code === 'string' ? json.code : 'msg.server_error';
      const errors = Array.isArray(json.errors) ? (json.errors as ApiFieldError[]) : [];
      if (code === 'msg.import_file_invalid') setProblem({ kind: 'file', reason: errors[0] });
      else if (code === 'msg.upload_failed') setProblem({ kind: 'interrupted' });
      else setProblem({ kind: 'code', code, params: json.params as Record<string, string | number> | undefined });
    } catch {
      setProblem({ kind: 'interrupted' });
    }
    setStep('choose'); // the files stay chosen, so the user can fix the file and try again
  }

  // Progress: ask until the job is done. There is no time-out in the page (US-050 AC2).
  useEffect(() => {
    if (step !== 'processing' || jobId === null) return;
    let alive = true;
    let timer: number | undefined;
    const poll = () => {
      api<{ import: Job }>(`/api/imports/${jobId}`)
        .then(({ import: j }) => {
          if (!alive) return;
          setJob(j);
          if (j.status === 'running') timer = window.setTimeout(poll, pollSettings.ms);
          else setStep('report');
        })
        .catch((err: ApiError) => {
          if (!alive) return;
          if (err.status === 0 || err.status >= 500) timer = window.setTimeout(poll, pollSettings.ms); // a hiccup: keep asking
          else {
            setProblem({ kind: 'code', code: err.code, params: err.params });
            setStep('choose');
          }
        });
    };
    poll();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [step, jobId]);

  // The reasons in the report come in the language the server knew when it answered; ask again when the user switches.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (step !== 'report' || jobId === null) return;
    api<{ import: Job }>(`/api/imports/${jobId}`).then(({ import: j }) => setJob(j)).catch(() => undefined);
  }, [lang]); // only a language change asks again, not a new job or step

  const problemText = (p: Problem): string => {
    if (p.kind === 'interrupted') return t('msg.upload_failed');
    if (p.kind === 'code') return errorText({ code: p.code, params: p.params });
    const why = p.reason ? errorText({ code: p.reason.code, params: p.reason.params }) : '';
    return why ? `${t('msg.import_file_invalid')} ${why}` : t('msg.import_file_invalid');
  };
  const sizeProblem = tooBig ? t('msg.import_reason_upload_too_large') : null;
  const shownProblem = problem ? problemText(problem) : sizeProblem;

  return (
    <>
      <h1 className="ttl">{t('import_csv')}</h1>
      <Steps step={step} />

      {step === 'choose' && (
        <section className="im-card" aria-label={t('import.step_upload')}>
          {shownProblem && (
            <div className="ban e" role="alert">
              <Icon name="ph-warning-circle" />
              <p data-test="state-error">{shownProblem}</p>
            </div>
          )}

          <div className="im-tpl">
            <span className="tt">
              <b>{t('import.template')}</b>
              <span className="hint" style={{ display: 'block' }}>{t('import.template_hint')}</span>
            </span>
            <a className="btn sec" href="/api/imports/template.xlsx" download data-test="download-template">
              <Icon name="ph-file-xls" />
              <span>{t('action.download_template')}</span>
            </a>
          </div>

          <div className="im-slot">
            <span className="lb">{t('import.csv_label')}</span>
            <span className="hint" style={{ margin: 0 }}>{t('import.step2_hint')}</span>
            {csv ? (
              <FileChip testId="file-csv" icon="ph-file-csv" onRemove={() => setCsv(null)} removeLabel={t('action.remove')}>
                <bdi dir="ltr">{csv.name}</bdi>
                <small>{t('import.size_mb', { mb: toMb(csv.size) })}</small>
              </FileChip>
            ) : (
              <Picker testId="choose-csv" icon="ph-file-csv" label={t('import.choose_csv')} accept=".csv,text/csv" onFiles={(f) => setCsv(f[0] ?? null)} />
            )}
          </div>

          <div className="im-slot">
            <span className="lb">{t('import.photos_label')}</span>
            <span className="hint" style={{ margin: 0 }}>{t('import.step3_hint')}</span>
            {photos.length > 0 ? (
              <FileChip testId="file-photos" icon="ph-image" onRemove={() => setPhotos([])} removeLabel={t('action.remove')}>
                <span>{t('import.photos_chosen', { n: photos.length, mb: toMb(photos.reduce((s, f) => s + f.size, 0)) })}</span>
                <small>{t('import.photos_hint')}</small>
              </FileChip>
            ) : (
              <Picker testId="choose-photos" icon="ph-image" label={t('import.choose_photos')} accept=".jpg,.jpeg,.png,.zip" multiple onFiles={setPhotos} />
            )}
          </div>

          {(csv || photos.length > 0) && (
            <div className="im-meter">
              <div className="tp">
                <span>{t('import.total', { mb: toMb(totalBytes) })}</span>
              </div>
              <div className="im-prog thin" role="progressbar" aria-valuenow={toMb(totalBytes)} aria-valuemin={0} aria-valuemax={500} aria-label={t('import.total_label')}>
                <span style={{ inlineSize: `${Math.min(100, (totalBytes / MAX_TOTAL) * 100)}%` }} />
              </div>
            </div>
          )}

          <div className="im-go">
            <button type="button" className="btn pri" disabled={!csv || tooBig} data-test="import-start" onClick={() => void start()}>
              <Icon name="ph-upload-simple" />
              <span>{t('action.import')}</span>
            </button>
            {!csv && <p className="hint">{t('import.need_csv')}</p>}
          </div>
        </section>
      )}

      {(step === 'uploading' || step === 'processing') && (
        <section className="im-card im-run" aria-live="polite" data-test="import-progress">
          <div className="im-file">
            <Icon name="ph-file-csv" />
            <span className="grow">
              <bdi dir="ltr">{csv?.name}</bdi>
              <small>{t('import.photos_chosen', { n: photos.length, mb: toMb(photos.reduce((s, f) => s + f.size, 0)) })}</small>
            </span>
          </div>
          {step === 'uploading' ? (
            <div>
              <div className="im-prog" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={t('import.step_upload')}>
                <span style={{ inlineSize: `${percent}%` }} />
              </div>
              <p className="im-bold">{t('import.uploading', { p: percent })}</p>
            </div>
          ) : (
            <div>
              <div className="im-prog" role="progressbar" aria-valuenow={job?.processed ?? 0} aria-valuemin={0} aria-valuemax={job?.total ?? 0} aria-label={t('import.step_check')}>
                <span style={{ inlineSize: `${job && job.total > 0 ? Math.min(100, (job.processed / job.total) * 100) : 0}%` }} />
              </div>
              <p className="im-bold">{t('import.in_progress')}</p>
              {job && <p className="hint">{t('import.rows_done', { done: job.processed, total: job.total })}</p>}
            </div>
          )}
          <p className="hint">{t('import.keep_open')}</p>
        </section>
      )}

      {step === 'report' && job && (
        <Report job={job} lang={lang} onAnother={reset} showFailed={job.status === 'failed'} />
      )}
    </>
  );
}

function Steps({ step }: { step: Step }) {
  const { t, n } = useT();
  const cur = step === 'report' ? 3 : step === 'processing' ? 2 : 1;
  const items: [number, string][] = [[1, 'import.step_upload'], [2, 'import.step_check'], [3, 'import.step_report']];
  return (
    <ol className="im-stp" aria-label={t('import.steps')} data-test="import-steps">
      {items.map(([i, key]) => (
        <li key={i} className={`${i === 3 ? 'l3' : ''}${i < cur ? ' done' : ''}`} aria-current={i === cur ? 'step' : undefined}>
          <span className="n">{i < cur ? <Icon name="ph-check" /> : n(i)}</span>
          <span className="tx">{t(key)}</span>
        </li>
      ))}
    </ol>
  );
}

function Picker({ testId, icon, label, accept, multiple, onFiles }: { testId: string; icon: string; label: string; accept: string; multiple?: boolean; onFiles: (f: File[]) => void }) {
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    onFiles(Array.from(e.target.files ?? []));
    e.target.value = '';
  };
  return (
    <label className="btn sec im-pick" data-test={testId}>
      <Icon name={icon} />
      <span>{label}</span>
      <input type="file" accept={accept} multiple={multiple} onChange={change} />
    </label>
  );
}

function FileChip({ testId, icon, onRemove, removeLabel, children }: { testId: string; icon: string; onRemove: () => void; removeLabel: string; children: ReactNode }) {
  return (
    <div className="im-file" data-test={testId}>
      <Icon name={icon} />
      <span className="grow">{children}</span>
      <button type="button" className="btn ic" aria-label={removeLabel} onClick={onRemove}>
        <Icon name="ph-x" />
      </button>
    </div>
  );
}

function Count({ testId, icon, label, value }: { testId: string; icon: string; label: string; value: number }) {
  const { n } = useT();
  return (
    <div data-test={testId}>
      <span className="lbl">
        <Icon name={icon} />
        <span>{label}</span>
      </span>
      <b>{n(value)}</b>
    </div>
  );
}

function Report({ job, lang, onAnother, showFailed }: { job: Job; lang: 'ar' | 'en'; onAnother: () => void; showFailed: boolean }) {
  const { t, n, digits } = useT();
  const c = job.counts;
  const result = (r: ReportRow) => {
    const info = RESULT[r.result];
    return (
      <span className={`im-res ${info.tone}`}>
        <Icon name={info.icon} />
        <span>{t(info.label)}</span>
      </span>
    );
  };
  const assetNo = (r: ReportRow) => (r.result === 'saved_nearby' && r.asset_no ? <bdi dir="ltr">{digits(r.asset_no)}</bdi> : null);

  return (
    <section aria-labelledby="im-rh" data-test="import-report">
      <div className="im-card">
        {showFailed && (
          <div className="ban e" role="alert">
            <Icon name="ph-warning-circle" />
            <p data-test="state-error">{t('msg.import_failed')}</p>
          </div>
        )}
        <h2 id="im-rh">{t('import_report')}</h2>
        <p className="hint">
          <bdi dir="ltr">{job.file_name}</bdi> · <span>{job.finished_at ? formatDateTime(job.finished_at, lang) : ''}</span>
        </p>
        <div className="im-sum">
          <Count testId="count-saved" icon="ph-check" label={t('import.saved')} value={c.saved} />
          <Count testId="count-nearby" icon="ph-map-pin" label={t('import.saved_nearby_label')} value={c.saved_nearby} />
          <Count testId="count-duplicate" icon="ph-stack" label={t('import.duplicate_label')} value={c.duplicate} />
          <Count testId="count-rejected" icon="ph-x-circle" label={t('import.rejected')} value={c.rejected} />
          <Count testId="count-unused" icon="ph-image" label={t('import.unused_label')} value={c.unused_photos} />
        </div>
        <div className="im-acts">
          <Link className="btn pri" to="/assets" data-test="view-assets">
            <span>{t('import.go_assets')}</span>
          </Link>
          <a className="btn sec" href={`/api/imports/${job.id}/report.csv`} download data-test="download-report">
            <Icon name="ph-download-simple" />
            <span>{t('action.download_report')}</span>
          </a>
          <button type="button" className="btn" onClick={onAnother}>
            <span>{t('import.another')}</span>
          </button>
        </div>

        {job.rows.length > 0 && (
          <>
            <h3 className="im-sech">{t('import.rows_to_check')}</h3>
            <ul className="im-rrows on-phone">
              {job.rows.map((r) => (
                <li key={r.row} data-test="report-row">
                  <span className="top">
                    <b>{t('import.row', { n: r.row })}</b>
                    {result(r)}
                  </span>
                  <span>{r.reason}</span>
                  {assetNo(r) && (
                    <small>
                      {t('asset.number')}: {assetNo(r)}
                    </small>
                  )}
                </li>
              ))}
            </ul>
            <div className="tw on-desk">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{t('import.col_row')}</th>
                    <th>{t('import.col_result')}</th>
                    <th>{t('import.col_reason')}</th>
                    <th>{t('asset.number')}</th>
                  </tr>
                </thead>
                <tbody>
                  {job.rows.map((r) => (
                    <tr key={r.row} data-test="report-row">
                      <td>{n(r.row)}</td>
                      <td>{result(r)}</td>
                      <td>{r.reason}</td>
                      <td className="im-no">{assetNo(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
