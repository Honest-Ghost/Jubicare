/**
 * Client-side photo compression before upload (01 §10): longest side ≤ 1600 px, JPEG 0.8.
 * `createImageBitmap` with `imageOrientation: 'from-image'` applies EXIF rotation.
 */
import { UPLOADS } from '@contracts';

export function isAllowedImage(file: File): boolean {
  return file.type.startsWith('image/');
}

export async function compressPhoto(
  file: Blob,
  maxPx: number = UPLOADS.COMPRESS_MAX_PX,
  quality: number = UPLOADS.JPEG_QUALITY,
): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxPx / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not process the photo'))),
      'image/jpeg',
      quality,
    ),
  );
}
