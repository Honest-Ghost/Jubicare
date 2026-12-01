/** Tenancy, identity, geography, masters, files and staff rows (03 §1). */
import type { Applicable, AttachmentKind, Role, StaffRole, StaffStatus } from '@contracts/enums';

export interface PartnerRow {
  id: number;
  name: string;
  shortName: string;
  legalName: string;
  logoUrl: string | null;
  techPartnerName: string;
  primaryColor: string;
  isActive: boolean;
  createdAt: string;
}

export interface SponsorRow {
  id: number;
  partnerId: number;
  name: string;
  logoUrl: string | null;
  tagline: string | null;
}

export interface UserRow {
  id: number;
  partnerId: number;
  role: Role;
  username: string;
  passwordHash: string;
  isActive: boolean;
  failedLoginCount: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  /** Terms and Conditions acceptance (old-app parity); absent/null = not yet agreed. */
  termsAcceptedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RefreshTokenRow {
  id: number;
  userId: number;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface CaptchaRow {
  id: string;
  answerHash: string;
  expiresAt: string;
  usedAt: string | null;
}

export interface StateRow {
  id: number;
  name: string;
}

export interface DistrictRow {
  id: number;
  stateId: number;
  name: string;
}

export interface BlockRow {
  id: number;
  stateId: number;
  districtId: number;
  name: string;
}

export interface VillageRow {
  id: number;
  stateId: number;
  districtId: number;
  blockId: number;
  name: string;
}

export interface NamedRow {
  id: number;
  name: string;
}

export interface AttachmentRow {
  id: number;
  partnerId: number;
  kind: AttachmentKind;
  storageKey: string;
  mime: string;
  sizeBytes: number;
  uploadedBy: number;
  activityId: number | null;
  attendanceId: number | null;
  createdAt: string;
  blob?: Blob;
}

export interface StaffProfileRow {
  id: number;
  userId: number;
  partnerId: number;
  role: StaffRole;
  fullName: string;
  registrationNo: string | null;
  contactNo: string;
  applicable: Applicable;
  stateId: number;
  districtId: number;
  blockId: number | null;
  villageId: number | null;
  degree: string | null;
  address: string | null;
  description: string | null;
  status: StaffStatus;
  profileImageId: number | null;
  signatureImageId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface StaffBlockAccessRow {
  staffId: number;
  blockId: number;
}

export interface StaffVillageAccessRow {
  staffId: number;
  villageId: number;
}
