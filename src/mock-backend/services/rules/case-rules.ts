/** Appointment / case state machine (01 §3.1). */
import type { AssignmentStatus, DeliveryStatus } from '@contracts/enums';
import type { AppointmentRow } from '../../db-types';
import { invalidState } from '../../lib/errors';

/** RULE: An appointment is ASSIGNED when it has a doctor, otherwise NOT_ASSIGNED. */
export function assignmentOf(doctorId: number | null): AssignmentStatus {
  return doctorId === null ? 'NOT_ASSIGNED' : 'ASSIGNED';
}

/** RULE: A doctor can be (re)assigned only while the case is still PENDING. */
export function assertAssignable(appointment: Pick<AppointmentRow, 'caseStatus'>): void {
  if (appointment.caseStatus === 'ATTENDED') {
    throw invalidState('This case has already been attended and can no longer be reassigned.');
  }
}

/**
 * RULE: Only the assigned doctor can submit, and only once. An ATTENDED case is immutable;
 * a repeated submit returns INVALID_STATE and never double-applies (04 §12).
 */
export function assertSubmittable(
  appointment: Pick<AppointmentRow, 'caseStatus' | 'doctorId'>,
  doctorStaffId: number,
): void {
  if (appointment.doctorId !== doctorStaffId) {
    throw invalidState('This case is not assigned to you.');
  }
  if (appointment.caseStatus === 'ATTENDED') {
    throw invalidState('This case has already been submitted.');
  }
}

/**
 * RULE: On submit the case becomes ATTENDED. Delivery status becomes PENDING when the
 * prescription has at least one line, otherwise NOT_REQUIRED.
 */
export function deliveryStatusOnSubmit(prescriptionLineCount: number): DeliveryStatus {
  return prescriptionLineCount > 0 ? 'PENDING' : 'NOT_REQUIRED';
}

/** RULE: Medicines can be delivered only for a case whose delivery status is PENDING. */
export function assertDeliverable(appointment: Pick<AppointmentRow, 'deliveryStatus'>): void {
  if (appointment.deliveryStatus !== 'PENDING') {
    throw invalidState(
      appointment.deliveryStatus === 'DELIVERED'
        ? 'These medicines have already been delivered.'
        : 'This case has no medicines waiting for delivery.',
    );
  }
}
