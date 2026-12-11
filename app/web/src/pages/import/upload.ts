import { ApiError, reportStatus } from '../../api';

export interface UploadAnswer {
  status: number;
  json: Record<string, unknown>;
}

// POST /api/imports as multipart. fetch() cannot report how much of the upload has gone, so this one call uses
// XMLHttpRequest (US-050: the percentage). Anything that did not reach the server at all is an ApiError with status 0.
export function uploadImport(form: FormData, onProgress: (percent: number) => void): Promise<UploadAnswer> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/imports');
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(Math.min(100, Math.floor((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(xhr.responseText || '{}') as Record<string, unknown>;
      } catch {
        json = {};
      }
      reportStatus(xhr.status);
      resolve({ status: xhr.status, json });
    };
    xhr.onerror = () => reject(new ApiError(0, 'msg.upload_failed'));
    xhr.send(form);
  });
}
