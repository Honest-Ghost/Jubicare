/**
 * Authentication (04 §1, 02 §7.2): single-use hashed captcha, generic login errors, rate limit
 * and lockout, short-lived access tokens and rotating hashed refresh tokens.
 */
import { LOGIN_FAILED_MESSAGE, LOGIN_THROTTLE, SESSION } from '@contracts/constants';
import type {
  CaptchaResponse,
  LoginRequest,
  LoginResponse,
  TokenResponse,
} from '@contracts/schemas/auth';
import type { JubicareDb } from '../db';
import type { UserRow } from '../db-types';
import { captchaSvgDataUri, randomCaptchaText } from '../lib/captcha-svg';
import { randomToken, randomUuid, sha256Hex, verifyPassword } from '../lib/crypto';
import { DomainError, unauthenticated } from '../lib/errors';
import { toStr, toStrOrNull } from '../lib/text';

const MINUTE = 60_000;
const plusMs = (ms: number): string => new Date(Date.now() + ms).toISOString();

/** Issues a captcha; the answer is stored only as a hash with a 2-minute TTL. */
export async function issueCaptcha(
  db: JubicareDb,
): Promise<{ response: CaptchaResponse; answer: string }> {
  const answer = randomCaptchaText();
  const captchaId = randomUuid();
  await db.captchas.add({
    id: captchaId,
    answerHash: await sha256Hex(answer),
    expiresAt: plusMs(SESSION.CAPTCHA_TTL_SEC * 1000),
    usedAt: null,
  });
  return { response: { captchaId, image: captchaSvgDataUri(answer) }, answer };
}

/** RULE: A captcha is valid once, before expiry, case-insensitively. It is burned on any attempt. */
async function consumeCaptcha(db: JubicareDb, id: string, text: string): Promise<boolean> {
  const row = await db.captchas.get(id);
  if (!row || row.usedAt || row.expiresAt < new Date().toISOString()) return false;
  await db.captchas.update(id, { usedAt: new Date().toISOString() });
  return row.answerHash === (await sha256Hex(text.trim().toUpperCase()));
}

/** RULE: 5 attempts per 15 minutes per username → RATE_LIMITED (real API: per IP + username). */
async function assertNotThrottled(db: JubicareDb, key: string): Promise<void> {
  const since = new Date(Date.now() - LOGIN_THROTTLE.WINDOW_MINUTES * MINUTE).toISOString();
  const recent = await db.loginAttempts
    .where('key')
    .equals(key)
    .filter((a) => a.at >= since && !a.success)
    .count();
  if (recent >= LOGIN_THROTTLE.MAX_ATTEMPTS_PER_WINDOW) {
    throw new DomainError(
      'RATE_LIMITED',
      'Too many attempts. Please wait a few minutes and try again.',
    );
  }
}

/** RULE: 10 consecutive failures lock the account for 15 minutes. */
async function recordFailure(
  db: JubicareDb,
  key: string,
  user: UserRow | undefined,
): Promise<never> {
  await db.loginAttempts.add({ key, at: new Date().toISOString(), success: false });
  if (user) {
    const failed = user.failedLoginCount + 1;
    const lock =
      failed >= LOGIN_THROTTLE.LOCK_AFTER_FAILURES
        ? plusMs(LOGIN_THROTTLE.LOCK_MINUTES * MINUTE)
        : user.lockedUntil;
    await db.users.update(user.id, { failedLoginCount: failed, lockedUntil: lock });
  }
  throw unauthenticated(LOGIN_FAILED_MESSAGE);
}

async function issueAccessToken(db: JubicareDb, userId: number): Promise<TokenResponse> {
  const accessToken = randomToken();
  await db.accessTokens.add({
    token: accessToken,
    userId,
    expiresAt: plusMs(SESSION.ACCESS_TOKEN_TTL_SEC * 1000),
  });
  return { accessToken, expiresIn: SESSION.ACCESS_TOKEN_TTL_SEC };
}

async function issueRefreshToken(db: JubicareDb, userId: number): Promise<string> {
  const token = randomToken();
  const now = new Date().toISOString();
  await db.refreshTokens.add({
    userId,
    tokenHash: await sha256Hex(token),
    expiresAt: plusMs(SESSION.REFRESH_TOKEN_TTL_DAYS * 1440 * MINUTE),
    revokedAt: null,
    createdAt: now,
  });
  return token;
}

export async function login(
  db: JubicareDb,
  body: LoginRequest,
): Promise<{ response: LoginResponse; refreshToken: string }> {
  const key = body.username.toLowerCase();
  await assertNotThrottled(db, key);
  const captchaOk = await consumeCaptcha(db, body.captchaId, body.captchaText);
  if (!captchaOk) {
    // Wrong captchas count towards the rate limit too (02 §7.2), without touching the account lock.
    await db.loginAttempts.add({ key, at: new Date().toISOString(), success: false });
    throw new DomainError('CAPTCHA_INVALID', LOGIN_FAILED_MESSAGE);
  }
  const user = await db.users.filter((u) => u.username.toLowerCase() === key).first();
  const locked = user?.lockedUntil && user.lockedUntil > new Date().toISOString();
  const staff = user ? await db.staffProfiles.where('userId').equals(user.id).first() : undefined;
  const isUsable = user && user.isActive && !locked && staff?.status !== 'INACTIVE';
  if (!isUsable || !(await verifyPassword(body.password, user.passwordHash)))
    return recordFailure(db, key, user);
  await db.users.update(user.id, {
    failedLoginCount: 0,
    lockedUntil: null,
    lastLoginAt: new Date().toISOString(),
  });
  await db.loginAttempts.add({ key, at: new Date().toISOString(), success: true });
  const token = await issueAccessToken(db, user.id);
  const response: LoginResponse = {
    ...token,
    user: {
      id: toStr(user.id),
      role: user.role,
      name: staff?.fullName ?? 'Admin',
      staffId: toStrOrNull(staff?.id),
      termsAcceptedAt: user.termsAcceptedAt ?? null,
    },
  };
  return { response, refreshToken: await issueRefreshToken(db, user.id) };
}

/** RULE: Refresh rotates the token: the presented one is revoked and a new pair is issued. */
export async function refresh(
  db: JubicareDb,
  presented: string | null,
): Promise<{ response: TokenResponse; refreshToken: string }> {
  if (!presented) throw unauthenticated();
  const row = await db.refreshTokens
    .where('tokenHash')
    .equals(await sha256Hex(presented))
    .first();
  if (!row || row.revokedAt || row.expiresAt < new Date().toISOString()) throw unauthenticated();
  await db.refreshTokens.update(row.id, { revokedAt: new Date().toISOString() });
  return {
    response: await issueAccessToken(db, row.userId),
    refreshToken: await issueRefreshToken(db, row.userId),
  };
}

export async function logout(
  db: JubicareDb,
  presented: string | null,
  accessToken: string | null,
): Promise<void> {
  if (presented) {
    const row = await db.refreshTokens
      .where('tokenHash')
      .equals(await sha256Hex(presented))
      .first();
    if (row) await db.refreshTokens.update(row.id, { revokedAt: new Date().toISOString() });
  }
  if (accessToken) await db.accessTokens.delete(accessToken);
}

/** Resolves a bearer token to an active user, or throws UNAUTHENTICATED (expired → client refreshes). */
export async function authenticate(db: JubicareDb, bearer: string | null): Promise<UserRow> {
  if (!bearer) throw unauthenticated();
  const token = await db.accessTokens.get(bearer);
  if (!token || token.expiresAt < new Date().toISOString())
    throw unauthenticated('Your session has expired');
  const user = await db.users.get(token.userId);
  if (!user || !user.isActive) throw unauthenticated();
  return user;
}
