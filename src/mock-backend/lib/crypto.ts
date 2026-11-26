/**
 * Crypto used by the mock. NOT production crypto:
 * - passwords use salted SHA-256 (the PHP backend must use Argon2id, 02 §7.2);
 * - the national-id key is a published demo key (the PHP backend reads its key from env).
 * Works in browsers and Node 22 via WebCrypto.
 */

const encoder = new TextEncoder();

/** Demo AES-256 key (hex). Documented in docs/handoff/BACKEND_REQUIREMENTS.md. Never use in production. */
export const DEMO_NATIONAL_ID_KEY_HEX = '6a75626963617265'.repeat(4);

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string): Uint8Array =>
  new Uint8Array((hex.match(/.{2}/g) ?? []).map((h) => parseInt(h, 16)));

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return toHex(new Uint8Array(digest));
}

/** Mock password hash: `sha256$<salt>$<hex>`. Deterministic for a given salt. */
export async function hashPassword(password: string, salt: string): Promise<string> {
  return `sha256$${salt}$${await sha256Hex(`${salt}:${password}`)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt = ''] = stored.split('$');
  return (await hashPassword(password, salt)) === stored;
}

export function randomToken(bytes = 32): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export function randomUuid(): string {
  return crypto.randomUUID();
}

let cachedKey: Promise<CryptoKey> | null = null;
function demoKey(): Promise<CryptoKey> {
  cachedKey ??= crypto.subtle.importKey(
    'raw',
    fromHex(DEMO_NATIONAL_ID_KEY_HEX).buffer as ArrayBuffer,
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  );
  return cachedKey;
}

/**
 * AES-256-GCM. Output hex = nonce(12) + tag(16) + ciphertext — the layout of
 * `patients.national_id_enc` in 03 so the PHP side can decrypt seeded values.
 */
export async function encryptNationalId(plain: string, nonce?: Uint8Array): Promise<string> {
  const iv = nonce ?? crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      await demoKey(),
      encoder.encode(plain),
    ),
  );
  const tag = sealed.slice(sealed.length - 16);
  const cipher = sealed.slice(0, sealed.length - 16);
  return toHex(iv) + toHex(tag) + toHex(cipher);
}

export async function decryptNationalId(hex: string): Promise<string> {
  const bytes = fromHex(hex);
  const iv = bytes.slice(0, 12);
  const tag = bytes.slice(12, 28);
  const cipher = bytes.slice(28);
  const sealed = new Uint8Array([...cipher, ...tag]);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    await demoKey(),
    sealed.buffer as ArrayBuffer,
  );
  return new TextDecoder().decode(plain);
}
