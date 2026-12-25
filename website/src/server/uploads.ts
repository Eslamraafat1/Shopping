import sharp from 'sharp';
import { AppError } from './errors';

const MAX = 8 * 1024 * 1024;
/** Decodes and re-encodes every picture: what is stored is a real image, without location or camera data. */
export async function cleanImage(base64: string, size = 1600): Promise<Buffer> {
  if (base64.length > (MAX * 4) / 3 + 4) throw new AppError('invalid', { reason: 'too_large' });
  try {
    const input = sharp(Buffer.from(base64, 'base64'), { limitInputPixels: 50_000_000 });
    const { format } = await input.metadata();
    if (!['jpeg', 'png', 'webp', 'heif'].includes(format ?? '')) throw new Error('format');
    return await input.rotate().resize(size, size, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  } catch { throw new AppError('invalid', { reason: 'not_an_image' }); }
}
