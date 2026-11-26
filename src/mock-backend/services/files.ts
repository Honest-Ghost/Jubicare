/** Attachment helpers shared by uploads, attendance and activities. */
import type { FileRef } from '@contracts/schemas/common';
import type { JubicareDb } from '../db';
import type { AttachmentRow } from '../db-types';
import { validationError } from '../lib/errors';
import { toId, toStr } from '../lib/text';
import type { AuthContext } from './auth-context';

export const fileRef = (id: number): FileRef => ({ id: toStr(id), url: `/files/${id}` });

/** RULE: Photos referenced by a record must exist, belong to the partner and be uploaded by the caller. */
export async function claimAttachments(
  db: JubicareDb,
  auth: AuthContext,
  ids: readonly string[],
  link: Partial<Pick<AttachmentRow, 'activityId' | 'attendanceId'>>,
): Promise<void> {
  const rows = await db.attachments.bulkGet(ids.map(toId));
  if (rows.some((r) => !r || r.partnerId !== auth.partner.id || r.uploadedBy !== auth.user.id)) {
    throw validationError([
      { field: 'photoIds', message: 'One of the photos could not be found. Please retake it.' },
    ]);
  }
  await Promise.all(ids.map((id) => db.attachments.update(toId(id), link)));
}

export async function photosOf(
  db: JubicareDb,
  key: 'activityId' | 'attendanceId',
  id: number,
): Promise<FileRef[]> {
  return (await db.attachments.where(key).equals(id).toArray()).map((a) => fileRef(a.id));
}
