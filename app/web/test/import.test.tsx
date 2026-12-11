// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { pollSettings } from '../src/pages/import/ImportPage';
import { ADMIN, DE, VIEWER, installApi, me, renderApp, useLang } from './helpers';

// A stand-in for XMLHttpRequest: the page uses it for the upload percentage. The test plays the server.
class FakeXHR {
  static last: FakeXHR;
  static all: FakeXHR[] = [];
  method = '';
  url = '';
  body: FormData | null = null;
  status = 0;
  responseText = '';
  withCredentials = false;
  upload: { onprogress: ((e: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  send(body: FormData) {
    this.body = body;
    FakeXHR.last = this;
    FakeXHR.all.push(this);
  }
  progress(loaded: number, total: number) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total });
  }
  respond(status: number, json: unknown) {
    this.status = status;
    this.responseText = JSON.stringify(json);
    this.onload?.();
  }
  fail() {
    this.onerror?.();
  }
}

const file = (name: string, bytes = 10, type = 'text/csv') => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: bytes });
  return f;
};
const MB = 1024 * 1024;

const REPORT = {
  id: 5, file_name: 'survey.csv', status: 'done', started_at: '2026-12-10T12:00:00Z', finished_at: '2026-12-10T12:40:00Z', total: 7, processed: 7,
  counts: { saved: 3, saved_nearby: 1, duplicate: 1, rejected: 2, no_photo: 4, unused_photos: 1 },
  rows: [
    { row: 3, result: 'saved_nearby', reason_code: 'import.saved_nearby', reason: 'Saved. Near the same category asset GA-000010.', asset_no: 'GA-000126', nearby_asset_nos: ['GA-000010'], name: 'A' },
    { row: 5, result: 'duplicate', reason_code: 'import.duplicate', reason: 'Already exists as GA-000010. Not saved.', asset_no: 'GA-000010', nearby_asset_nos: [], name: 'B' },
    { row: 6, result: 'rejected', reason_code: 'import.unknown_category', reason: 'The category does not exist.', asset_no: null, nearby_asset_nos: [], name: 'C' },
  ],
};

const routes = (job: unknown = REPORT) => ({ 'GET /api/imports/5': () => ({ json: { import: job } }) });

beforeEach(async () => {
  FakeXHR.all = [];
  (globalThis as unknown as { XMLHttpRequest: unknown }).XMLHttpRequest = FakeXHR;
  pollSettings.ms = 5;
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

async function open(user = DE, extra: Record<string, () => { json?: unknown; status?: number } | Promise<{ json?: unknown; status?: number }>> = {}) {
  installApi({ ...me(user), ...extra });
  renderApp('/import');
  return screen.findByTestId('import-steps');
}
const pickCsv = (name = 'survey.csv', bytes = 2 * MB) =>
  fireEvent.change(screen.getByTestId('choose-csv').querySelector('input')!, { target: { files: [file(name, bytes)] } });
const pickPhotos = (...files: File[]) => fireEvent.change(screen.getByTestId('choose-photos').querySelector('input')!, { target: { files } });
const start = () => fireEvent.click(screen.getAllByTestId('import-start')[0]!);

describe('import page: access and the first step (US-033, US-034)', () => {
  it('a Viewer gets the no-permission page', async () => {
    installApi(me(VIEWER));
    renderApp('/import');
    expect(await screen.findByTestId('forbidden')).toBeTruthy();
  });

  it('offers the Excel template as a download of the server file', async () => {
    await open();
    const link = screen.getByTestId('download-template');
    expect(link.getAttribute('href')).toBe('/api/imports/template.xlsx');
    expect(link.hasAttribute('download')).toBe(true);
  });

  it('keeps Import disabled, with the reason, until a CSV is chosen', async () => {
    await open();
    expect((screen.getByTestId('import-start') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Choose a CSV file first.')).toBeTruthy();
    pickCsv();
    expect((screen.getByTestId('import-start') as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByText('Choose a CSV file first.')).toBeNull();
  });

  it('shows the chosen files, the total size against 500 MB, and lets the user remove them', async () => {
    await open();
    pickCsv('survey_dammam.csv', 2 * MB);
    pickPhotos(file('a.jpg', 40 * MB, 'image/jpeg'), file('b.zip', 46 * MB, 'application/zip'));
    expect(screen.getByTestId('file-csv').textContent).toContain('survey_dammam.csv');
    expect(screen.getByTestId('file-csv').textContent).toContain('2 MB');
    expect(screen.getByTestId('file-photos').textContent).toContain('2 photos, 86 MB');
    expect(screen.getByText('Total 88 of 500 MB')).toBeTruthy();
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('88');
    fireEvent.click(within(screen.getByTestId('file-photos')).getByRole('button'));
    expect(screen.queryByTestId('file-photos')).toBeNull();
    expect(screen.getByText('Total 2 of 500 MB')).toBeTruthy();
  });

  it('blocks a total over 500 MB with the server\'s own message and sends nothing', async () => {
    await open();
    pickCsv('s.csv', 1 * MB);
    pickPhotos(file('big.zip', 500 * MB, 'application/zip'));
    expect((screen.getByTestId('import-start') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('state-error').textContent).toContain('larger than 500 MB');
    expect(FakeXHR.all).toHaveLength(0);
  });
});

describe('import page: upload, progress and report (US-050)', () => {
  it('uploads the CSV and every photo in one multipart request, then shows the percentage', async () => {
    await open();
    pickCsv();
    pickPhotos(file('a.jpg', 10, 'image/jpeg'), file('b.png', 10, 'image/png'));
    start();
    const x = FakeXHR.last;
    expect(x.method).toBe('POST');
    expect(x.url).toBe('/api/imports');
    expect(x.withCredentials).toBe(true);
    expect((x.body!.get('csv') as File).name).toBe('survey.csv');
    expect(x.body!.getAll('photos').map((f) => (f as File).name)).toEqual(['a.jpg', 'b.png']);
    expect(screen.getByTestId('import-progress')).toBeTruthy();
    x.progress(45, 100);
    await waitFor(() => expect(screen.getByText('Uploading files: 45%')).toBeTruthy());
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('45');
  });

  it('polls the job until it is done, shows rows done of total, then the report', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    let polls = 0;
    await open(DE, {
      'GET /api/imports/5': async () => {
        if (polls++ < 1) return { json: { import: { ...REPORT, status: 'running', processed: 3, total: 10, rows: [], finished_at: null } } };
        await gate; // the job stays "running" until the test lets it finish
        return { json: { import: REPORT } };
      },
    });
    pickCsv();
    start();
    FakeXHR.last.respond(202, { import: { id: 5, status: 'running', total: 10, processed: 0 } });
    await waitFor(() => expect(screen.getByText('3 of 10 rows')).toBeTruthy());
    expect(screen.getByText('Import in progress…')).toBeTruthy();
    expect(screen.getByText('Keep this page open until the report appears.')).toBeTruthy();
    expect(screen.getByTestId('import-steps').querySelector('[aria-current="step"]')!.textContent).toContain('Check');
    release();
    const report = await screen.findByTestId('import-report');
    expect(screen.getByTestId('import-steps').querySelector('[aria-current="step"]')!.textContent).toContain('Report');
    expect(within(screen.getByTestId('count-saved')).getByText('3')).toBeTruthy();
    expect(within(screen.getByTestId('count-nearby')).getByText('1')).toBeTruthy();
    expect(within(screen.getByTestId('count-duplicate')).getByText('1')).toBeTruthy();
    expect(within(screen.getByTestId('count-rejected')).getByText('2')).toBeTruthy();
    expect(within(screen.getByTestId('count-unused')).getByText('1')).toBeTruthy();
    expect(report.textContent).toContain('survey.csv');
  });

  it('lists only the rows that need a look, with the result in words and the server\'s reason', async () => {
    await open(DE, routes());
    pickCsv();
    start();
    FakeXHR.last.respond(202, { import: { id: 5, status: 'running', total: 7, processed: 0 } });
    await screen.findByTestId('import-report');
    const rows = screen.getAllByTestId('report-row').filter((r) => r.closest('.on-desk'));
    expect(rows).toHaveLength(3);
    expect(rows[0]!.textContent).toContain('3');
    expect(rows[0]!.textContent).toContain('Saved – nearby');
    expect(rows[0]!.textContent).toContain('GA-000126');
    expect(rows[1]!.textContent).toContain('Duplicate');
    expect(rows[1]!.textContent).toContain('Already exists as GA-000010. Not saved.');
    expect(within(rows[1]!).queryByText('GA-000010', { selector: 'bdi' })).toBeNull(); // no asset number: nothing was created
    expect(rows[2]!.textContent).toContain('Rejected');
    expect(rows[2]!.textContent).toContain('The category does not exist.');
  });

  it('offers View assets and Download report (the server CSV), and Import another file starts again', async () => {
    await open(DE, routes());
    pickCsv();
    start();
    FakeXHR.last.respond(202, { import: { id: 5, status: 'running', total: 7, processed: 0 } });
    await screen.findByTestId('import-report');
    expect(screen.getByTestId('view-assets').getAttribute('href')).toBe('/assets');
    const dl = screen.getByTestId('download-report');
    expect(dl.getAttribute('href')).toBe('/api/imports/5/report.csv');
    expect(dl.hasAttribute('download')).toBe(true);
    fireEvent.click(screen.getByText('Import another file'));
    expect(screen.queryByTestId('import-report')).toBeNull();
    expect((screen.getByTestId('import-start') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByTestId('file-csv')).toBeNull();
  });

  it('shows a stopped job as an error above what was saved so far', async () => {
    await open(DE, routes({ ...REPORT, status: 'failed' }));
    pickCsv();
    start();
    FakeXHR.last.respond(202, { import: { id: 5, status: 'running', total: 7, processed: 0 } });
    await screen.findByTestId('import-report');
    expect(screen.getByTestId('state-error').textContent).toContain('The import stopped because of an error');
  });

  it('shows Arabic-Indic digits and Arabic labels in Arabic', async () => {
    await useLang('ar');
    await open(DE, routes());
    pickCsv();
    start();
    FakeXHR.last.respond(202, { import: { id: 5, status: 'running', total: 7, processed: 0 } });
    await screen.findByTestId('import-report');
    expect(screen.getByTestId('count-saved').textContent).toContain('٣');
    expect(screen.getByTestId('count-saved').textContent).not.toMatch(/[0-9]/);
    expect(screen.getByTestId('count-saved').textContent).toContain('تم الحفظ');
  });
});

describe('import page: refusals (US-034 AC7, US-050)', () => {
  const sent = async () => {
    await open();
    pickCsv();
    pickPhotos(file('a.jpg', 10, 'image/jpeg'));
    start();
  };

  it('a refused file names the reason, in the page language, and keeps the chosen files', async () => {
    await sent();
    FakeXHR.last.respond(422, { code: 'msg.import_file_invalid', message: 'x', field: 'csv', errors: [{ field: 'csv', code: 'msg.import_reason_missing_column', params: { column: 'latitude' } }] });
    const err = await screen.findByTestId('state-error');
    expect(err.textContent).toContain('The file can\'t be imported.');
    expect(err.textContent).toContain('The column "latitude" is missing from the first row.');
    expect(screen.getByTestId('file-csv')).toBeTruthy();
    expect(screen.getByTestId('file-photos')).toBeTruthy();
    expect(screen.getByTestId('import-steps').querySelector('[aria-current="step"]')!.textContent).toContain('Upload');
    // fix and try again: the same button works
    start();
    expect(FakeXHR.all).toHaveLength(2);
  });

  it('an interrupted upload says nothing was saved', async () => {
    await sent();
    FakeXHR.last.fail();
    expect((await screen.findByTestId('state-error')).textContent).toContain('The upload did not finish. Nothing was saved');
  });

  it('an upload cut short by the server (400) says the same', async () => {
    await sent();
    FakeXHR.last.respond(400, { code: 'msg.upload_failed', message: 'x' });
    expect((await screen.findByTestId('state-error')).textContent).toContain('Nothing was saved');
  });

  it('a geofenced user with no district boundaries loaded sees the server message', async () => {
    await sent();
    FakeXHR.last.respond(503, { code: 'msg.boundaries_unavailable', message: 'x' });
    expect((await screen.findByTestId('state-error')).textContent).toBeTruthy();
    expect(screen.getByTestId('state-error').textContent).not.toContain('msg.');
  });
});

describe('import page: roles', () => {
  it('an administrator can import too', async () => {
    await open(ADMIN);
    expect(screen.getByTestId('choose-csv')).toBeTruthy();
  });
});
