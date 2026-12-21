import sharp from 'sharp';

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // V2-T5: 5 MB
export const MAX_PHOTO_SIDE = 1600;

export interface ProcessedPhoto {
  data: Buffer;
  width: number;
  height: number;
}

// D-037: JPG or PNG only, decided by the file content (not the name). Applies the EXIF orientation,
// shrinks to at most 1600 px on the long side and stores JPEG quality 80. Returns null when the
// content is not a JPG or PNG image.
export async function processPhoto(input: Buffer): Promise<ProcessedPhoto | null> {
  try {
    const format = (await sharp(input).metadata()).format;
    if (format !== 'jpeg' && format !== 'png') return null;
    const { data, info } = await sharp(input)
      .rotate()
      .resize({ width: MAX_PHOTO_SIDE, height: MAX_PHOTO_SIDE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch {
    return null;
  }
}
