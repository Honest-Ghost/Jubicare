/** Auth contracts (04 §1). */
import { z } from 'zod';
import { ROLES } from '../enums';
import { SESSION } from '../constants';
import { IdSchema, IsoDateTimeSchema } from './common';

export const CaptchaResponseSchema = z.object({
  captchaId: z.string(),
  /** SVG data-URI with 4 characters. */
  image: z.string(),
});
export type CaptchaResponse = z.infer<typeof CaptchaResponseSchema>;

export const LoginRequestSchema = z.strictObject({
  username: z.string().trim().min(1, { error: 'Username is required' }).max(100),
  password: z.string().min(1, { error: 'Password is required' }).max(200),
  captchaId: z.string().min(1).max(64),
  captchaText: z
    .string()
    .trim()
    .length(SESSION.CAPTCHA_LENGTH, { error: 'Enter the 4 characters shown' }),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const AuthUserSchema = z.object({
  id: IdSchema,
  role: z.enum(ROLES),
  name: z.string(),
  /** Staff profile id for field roles; null for ADMIN. */
  staffId: IdSchema.nullable(),
  /** When the user agreed to the Terms and Conditions; null = must agree before using the app. */
  termsAcceptedAt: IsoDateTimeSchema.nullable(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const TokenResponseSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number().int(),
});
export type TokenResponse = z.infer<typeof TokenResponseSchema>;

export const LoginResponseSchema = TokenResponseSchema.extend({ user: AuthUserSchema });
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const PartnerSchema = z.object({
  name: z.string(),
  shortName: z.string(),
  legalName: z.string(),
  logoUrl: z.string().nullable(),
  techPartnerName: z.string(),
  primaryColor: z.string(),
});
export type Partner = z.infer<typeof PartnerSchema>;

export const SponsorSchema = z.object({
  name: z.string(),
  logoUrl: z.string().nullable(),
  tagline: z.string().nullable(),
});
export type Sponsor = z.infer<typeof SponsorSchema>;

export const ScopeSchema = z.object({
  districtIds: z.array(IdSchema),
  blockIds: z.array(IdSchema),
  villageIds: z.array(IdSchema),
});
export type Scope = z.infer<typeof ScopeSchema>;

/** Read-only profile for SH-03 My Profile (field roles; null for ADMIN) [A-32]. */
export const MyProfileSchema = z.object({
  fullName: z.string(),
  contactNo: z.string(),
  address: z.string().nullable(),
  degree: z.string().nullable(),
  registrationNo: z.string().nullable(),
  profileImageUrl: z.string().nullable(),
});
export type MyProfile = z.infer<typeof MyProfileSchema>;

export const MeResponseSchema = z.object({
  user: AuthUserSchema,
  profile: MyProfileSchema.nullable(),
  partner: PartnerSchema,
  sponsors: z.array(SponsorSchema),
  scope: ScopeSchema,
});
export type MeResponse = z.infer<typeof MeResponseSchema>;

export const TermsAcceptResultSchema = z.object({ termsAcceptedAt: IsoDateTimeSchema });
export type TermsAcceptResult = z.infer<typeof TermsAcceptResultSchema>;
