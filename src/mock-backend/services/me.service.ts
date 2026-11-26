/** `GET /auth/me`: user, partner branding, sponsors and resolved scope (04 §1). */
import type { MeResponse } from '@contracts/schemas/auth';
import type { JubicareDb } from '../db';
import { toStr, toStrOrNull } from '../lib/text';
import type { AuthContext } from './auth-context';

export async function meResponse(db: JubicareDb, auth: AuthContext): Promise<MeResponse> {
  const { partner, staff, user } = auth;
  const sponsors = await db.sponsors.where('partnerId').equals(partner.id).toArray();
  const villages =
    auth.villageIds === null
      ? await db.villages.toArray()
      : await db.villages.bulkGet([...auth.villageIds]);
  const inScope = villages.filter((v): v is NonNullable<typeof v> => !!v);
  const unique = (ids: number[]) => [...new Set(ids)].map(toStr);
  return {
    user: {
      id: toStr(user.id),
      role: user.role,
      name: staff?.fullName ?? 'Admin',
      staffId: toStrOrNull(staff?.id),
    },
    profile: staff
      ? {
          fullName: staff.fullName,
          contactNo: staff.contactNo,
          address: staff.address,
          degree: staff.degree,
          registrationNo: staff.registrationNo,
          profileImageUrl: staff.profileImageId ? `/files/${staff.profileImageId}` : null,
        }
      : null,
    partner: {
      name: partner.name,
      shortName: partner.shortName,
      legalName: partner.legalName,
      logoUrl: partner.logoUrl,
      techPartnerName: partner.techPartnerName,
      primaryColor: partner.primaryColor,
    },
    sponsors: sponsors.map((s) => ({ name: s.name, logoUrl: s.logoUrl, tagline: s.tagline })),
    scope: {
      districtIds: unique(inScope.map((v) => v.districtId)),
      blockIds: unique(inScope.map((v) => v.blockId)),
      villageIds: unique(inScope.map((v) => v.id)),
    },
  };
}
