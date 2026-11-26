/** Uploads (04 §10): MIME allow-list, size limit, magic-byte sniff, partner-checked download. */
import { UPLOADS } from '@contracts/constants';
import type { AttachmentKind } from '@contracts/enums';
import type { UploadResult } from '@contracts/schemas/insights';
import type { JubicareDb } from '../db';
import { notFound, validationError } from '../lib/errors';
import { randomToken } from '../lib/crypto';
import type { AuthContext } from './auth-context';
import { fileRef } from './files';

const MAGIC: Record<string, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'image/webp': [0x52, 0x49, 0x46, 0x46],
};

/** RULE: Only JPEG/PNG/WebP ≤ 5 MB whose first bytes match the declared type are accepted. */
async function assertImage(file: Blob): Promise<void> {
  const allowed = (UPLOADS.ALLOWED_MIME as readonly string[]).includes(file.type);
  if (!allowed)
    throw validationError([
      { field: 'file', message: 'Only JPEG, PNG or WebP images are allowed' },
    ]);
  if (file.size > UPLOADS.MAX_BYTES)
    throw validationError([{ field: 'file', message: 'Image must be 5 MB or smaller' }]);
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (!(MAGIC[file.type] ?? []).every((b, i) => head[i] === b))
    throw validationError([{ field: 'file', message: 'The file is not a valid image' }]);
}

export async function saveUpload(
  db: JubicareDb,
  auth: AuthContext,
  kind: AttachmentKind,
  file: unknown,
): Promise<UploadResult> {
  if (!(file instanceof Blob))
    throw validationError([{ field: 'file', message: 'Choose an image to upload' }]);
  await assertImage(file);
  const id = await db.attachments.add({
    partnerId: auth.partner.id,
    kind,
    storageKey: `uploads/${randomToken(8)}`,
    mime: file.type,
    sizeBytes: file.size,
    uploadedBy: auth.user.id,
    activityId: null,
    attendanceId: null,
    createdAt: new Date().toISOString(),
    blob: file,
  });
  return fileRef(id);
}

export async function readFile(db: JubicareDb, auth: AuthContext, id: number): Promise<Blob> {
  const row = await db.attachments.get(id);
  if (!row || row.partnerId !== auth.partner.id || !row.blob) throw notFound('File');
  return row.blob;
}
