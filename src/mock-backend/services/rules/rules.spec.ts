import { applyDelivery } from './stock-rules';
import {
  assertAssignable,
  assertDeliverable,
  assertSubmittable,
  assignmentOf,
  deliveryStatusOnSubmit,
} from './case-rules';
import { assertTransitionAllowed, nextRequestStatus, revertTarget } from './medicine-request-rules';
import { resolveScopeVillageIds } from './scope-rules';
import { familyCodeRoot, medicineRequestCode, memberUniqueCode, patientDisplayId } from './codes';
import { ageBandLabel, effectiveAge } from './age-rules';
import { attendanceState, totalRunKm } from './attendance-rules';
import { DomainError } from '../../lib/errors';

const codeOf = (fn: () => void): string | undefined => {
  try {
    fn();
    return undefined;
  } catch (e) {
    return (e as DomainError).code;
  }
};

describe('case state machine (01 §3.1)', () => {
  it('derives assignment from doctorId', () => {
    expect(assignmentOf(null)).toBe('NOT_ASSIGNED');
    expect(assignmentOf(3)).toBe('ASSIGNED');
  });
  it('sets delivery PENDING with lines, NOT_REQUIRED without', () => {
    expect(deliveryStatusOnSubmit(2)).toBe('PENDING');
    expect(deliveryStatusOnSubmit(0)).toBe('NOT_REQUIRED');
  });
  it('allows submit only for own pending case', () => {
    expect(
      codeOf(() => assertSubmittable({ caseStatus: 'PENDING', doctorId: 3 }, 3)),
    ).toBeUndefined();
    expect(codeOf(() => assertSubmittable({ caseStatus: 'ATTENDED', doctorId: 3 }, 3))).toBe(
      'INVALID_STATE',
    );
    expect(codeOf(() => assertSubmittable({ caseStatus: 'PENDING', doctorId: 4 }, 3))).toBe(
      'INVALID_STATE',
    );
  });
  it('blocks reassigning attended cases and repeated delivery', () => {
    expect(codeOf(() => assertAssignable({ caseStatus: 'ATTENDED' }))).toBe('INVALID_STATE');
    expect(codeOf(() => assertDeliverable({ deliveryStatus: 'DELIVERED' }))).toBe('INVALID_STATE');
    expect(codeOf(() => assertDeliverable({ deliveryStatus: 'PENDING' }))).toBeUndefined();
  });
});

describe('medicine request workflow', () => {
  it('moves one step forward with role rules', () => {
    expect(nextRequestStatus('REQUESTED')).toBe('DISPATCHED');
    expect(
      codeOf(() => assertTransitionAllowed('ADMIN', 'REQUESTED', 'DISPATCHED', false)),
    ).toBeUndefined();
    expect(codeOf(() => assertTransitionAllowed('ADMIN', 'DISPATCHED', 'DELIVERED', false))).toBe(
      'FORBIDDEN',
    );
    expect(
      codeOf(() => assertTransitionAllowed('PHARMACIST', 'DISPATCHED', 'DELIVERED', true)),
    ).toBeUndefined();
    expect(
      codeOf(() => assertTransitionAllowed('PHARMACIST', 'DISPATCHED', 'DELIVERED', false)),
    ).toBe('FORBIDDEN');
    expect(codeOf(() => assertTransitionAllowed('ADMIN', 'REQUESTED', 'DELIVERED', false))).toBe(
      'INVALID_STATE',
    );
  });
  it('reverts one step but not below REQUESTED', () => {
    expect(revertTarget('DELIVERED')).toBe('DISPATCHED');
    expect(codeOf(() => revertTarget('REQUESTED'))).toBe('INVALID_STATE');
  });
});

describe('resolveScope order (03 §0)', () => {
  const villages = [
    { id: 1, blockId: 10, districtId: 100 },
    { id: 2, blockId: 10, districtId: 100 },
    { id: 3, blockId: 11, districtId: 100 },
    { id: 4, blockId: 12, districtId: 101 },
  ];
  const base = {
    villageId: null,
    blockId: null,
    districtId: 100,
    villageAccess: [],
    blockAccess: [],
  };
  it('prefers explicit village access, then block access, then own village, block, district', () => {
    expect(
      resolveScopeVillageIds(
        { ...base, villageAccess: [4], blockAccess: [10], villageId: 1 },
        villages,
      ),
    ).toEqual([4]);
    expect(resolveScopeVillageIds({ ...base, blockAccess: [10], villageId: 3 }, villages)).toEqual([
      1, 2,
    ]);
    expect(resolveScopeVillageIds({ ...base, villageId: 3, blockId: 10 }, villages)).toEqual([3]);
    expect(resolveScopeVillageIds({ ...base, blockId: 11 }, villages)).toEqual([3]);
    expect(resolveScopeVillageIds(base, villages)).toEqual([1, 2, 3]);
  });
});

describe('codes, stock, age, attendance', () => {
  it('formats codes', () => {
    expect(medicineRequestCode('Chitradurga', 1884)).toBe('CHI2884');
    expect(patientDisplayId(1618001, 'Medihelp')).toBe('1618001 (Medihelp)');
    expect(memberUniqueCode(familyCodeRoot('pus', '0007'), 1)).toBe('PUS-0007-1');
  });
  it('floors stock at zero and reports shortfall', () => {
    expect(applyDelivery(10, 4)).toEqual({ newQuantity: 6, shortfall: 0 });
    expect(applyDelivery(3, 10)).toEqual({ newQuantity: 0, shortfall: 7 });
  });
  it('derives age and bands', () => {
    expect(effectiveAge({ ageYears: 30, dob: null }, '2026-11-27')).toBe(30);
    expect(effectiveAge({ ageYears: null, dob: '2000-11-28' }, '2026-11-27')).toBe(25);
    expect(ageBandLabel(17)).toBe('0-17');
    expect(ageBandLabel(70)).toBe('65+');
  });
  it('computes total run and attendance state', () => {
    expect(totalRunKm(100.5, 160)).toBe(59.5);
    expect(attendanceState(false)).toBe('PENDING');
    expect(attendanceState(true)).toBe('DONE');
  });
});
