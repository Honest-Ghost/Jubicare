/** Medicine request workflow REQUESTED → DISPATCHED → DELIVERED (01 §3.1, A-02). */
import type { MedicineRequestStatus, Role } from '@contracts/enums';
import { MEDICINE_REQUEST_STATUSES } from '@contracts/enums';
import { forbidden, invalidState } from '../../lib/errors';

export function nextRequestStatus(current: MedicineRequestStatus): MedicineRequestStatus | null {
  const i = MEDICINE_REQUEST_STATUSES.indexOf(current);
  return MEDICINE_REQUEST_STATUSES[i + 1] ?? null;
}

export function previousRequestStatus(
  current: MedicineRequestStatus,
): MedicineRequestStatus | null {
  const i = MEDICINE_REQUEST_STATUSES.indexOf(current);
  return i > 0 ? (MEDICINE_REQUEST_STATUSES[i - 1] ?? null) : null;
}

/**
 * RULE: Requests only move one step forward. ADMIN dispatches (REQUESTED → DISPATCHED);
 * the requesting PHARMACIST confirms receipt (DISPATCHED → DELIVERED). Every change writes a
 * history row.
 */
export function assertTransitionAllowed(
  role: Role,
  current: MedicineRequestStatus,
  to: MedicineRequestStatus,
  isOwnRequest: boolean,
): void {
  if (nextRequestStatus(current) !== to) {
    throw invalidState(`A ${current.toLowerCase()} request cannot move to ${to.toLowerCase()}.`);
  }
  if (role === 'ADMIN' && to !== 'DISPATCHED')
    throw forbidden('Only the pharmacist can confirm delivery.');
  if (role === 'PHARMACIST' && (to !== 'DELIVERED' || !isOwnRequest)) {
    throw forbidden('You can only confirm receipt of your own dispatched requests.');
  }
}

/** RULE: ADMIN may revert a request one step back (not below REQUESTED); history is written. */
export function revertTarget(current: MedicineRequestStatus): MedicineRequestStatus {
  const target = previousRequestStatus(current);
  if (!target) throw invalidState('A requested item cannot be reverted further.');
  return target;
}
