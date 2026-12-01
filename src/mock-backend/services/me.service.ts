/** `GET /auth/me`: user, partner branding, sponsors and resolved scope (04 §1). */
import type { MeResponse, MyProfile, Scope } from '@contracts/schemas/auth';
import type { StaffProfileRow } from '../db-types';
import type { JubicareDb } from '../db';
import { must } from '../lib/errors';
import { toStr, toStrOrNull } from '../lib/text';
import type { AuthContext } from './auth-context';

function profileOf(staff: StaffProfileRow | null): MyProfile | null {
  if (!staff) return null;
  return {
    fullName: staff.fullName,
    contactNo: staff.contactNo,
    address: staff.address,
    degree: staff.degree,
    registrationNo: staff.registrationNo,
    profileImageUrl: staff.profileImageId ? `/files/${staff.profileImageId}` : null,
  };
}

async function scopeOf(db: JubicareDb, auth: AuthContext): Promise<Scope> {
  const villages =
    auth.villageIds === null
      ? await db.villages.toArray()
      : await db.villages.bulkGet([...auth.villageIds]);
  const inScope = villages.filter((v): v is NonNullable<typeof v> => !!v);
  const unique = (ids: number[]) => [...new Set(ids)].map(toStr);
  return {
    districtIds: unique(inScope.map((v) => v.districtId)),
    blockIds: unique(inScope.map((v) => v.blockId)),
    villageIds: unique(inScope.map((v) => v.id)),
  };
}

export async function meResponse(db: JubicareDb, auth: AuthContext): Promise<MeResponse> {
  const { partner, staff, user } = auth;
  const sponsors = await db.sponsors.where('partnerId').equals(partner.id).toArray();
  return {
    user: {
      id: toStr(user.id),
      role: user.role,
      name: staff?.fullName ?? 'Admin',
      staffId: toStrOrNull(staff?.id),
      termsAcceptedAt: user.termsAcceptedAt ?? null,
    },
    profile: profileOf(staff),
    partner: {
      name: partner.name,
      shortName: partner.shortName,
      legalName: partner.legalName,
      logoUrl: partner.logoUrl,
      techPartnerName: partner.techPartnerName,
      primaryColor: partner.primaryColor,
    },
    sponsors: sponsors.map((s) => ({ name: s.name, logoUrl: s.logoUrl, tagline: s.tagline })),
    scope: await scopeOf(db, auth),
  };
}

/** RULE: Terms acceptance is recorded once; later calls keep the first time. */
export async function acceptTerms(
  db: JubicareDb,
  auth: AuthContext,
): Promise<{ termsAcceptedAt: string }> {
  const user = must(await db.users.get(auth.user.id), 'User');
  const termsAcceptedAt = user.termsAcceptedAt ?? new Date().toISOString();
  if (!user.termsAcceptedAt) await db.users.update(user.id, { termsAcceptedAt });
  return { termsAcceptedAt };
}
