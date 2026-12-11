import type { FastifyRequest } from 'fastify';

export interface UploadedPhoto {
  data: Buffer | null;
  tooLarge: boolean;
  /** Import only: the photo name that the CSV row gave but that was not uploaded (US-049 AC3). */
  missing?: string;
}

export interface WriteForm {
  fields: Record<string, unknown>;
  photos: UploadedPhoto[];
  tooManyPhotos: boolean;
}

export const MAX_UPLOADS = 4; // one more than allowed, so that "4 photos" is seen and refused as msg.photo_max

// Reads POST and PUT /api/assets: multipart (fields plus up to 3 files named "photos"), or plain JSON without photos.
export async function readWriteForm(req: FastifyRequest): Promise<WriteForm> {
  if (!req.isMultipart()) {
    const body = req.body;
    return { fields: body && typeof body === 'object' ? (body as Record<string, unknown>) : {}, photos: [], tooManyPhotos: false };
  }
  const fields: Record<string, unknown> = {};
  const photos: UploadedPhoto[] = [];
  let tooManyPhotos = false;
  try {
    for await (const part of req.parts()) {
      if (part.type === 'file') {
        if (part.fieldname !== 'photos' || part.filename === '') {
          part.file.resume();
          continue;
        }
        // throwFileSizeLimit is off, so a file over the limit arrives cut short and flagged as truncated.
        const data = await part.toBuffer();
        photos.push(part.file.truncated ? { data: null, tooLarge: true } : { data, tooLarge: false });
      } else {
        const old = fields[part.fieldname];
        fields[part.fieldname] = old === undefined ? part.value : [...(Array.isArray(old) ? old : [old]), part.value];
      }
    }
  } catch (err) {
    if ((err as { code?: string }).code !== 'FST_FILES_LIMIT') throw err;
    tooManyPhotos = true;
  }
  return { fields, photos, tooManyPhotos };
}
