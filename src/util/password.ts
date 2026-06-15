import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  type BinaryLike,
  type ScryptOptions,
} from 'node:crypto';

const STORAGE_PREFIX = 'v1';
const KEYLEN = 64;
const SCRYPT_OPTS: ScryptOptions = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function scryptAsync(password: BinaryLike, salt: BinaryLike, keylen: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

/** Same as client: HMAC-SHA256(password, key MESE-Next) as lowercase hex (64 chars). */
export function clientPasswordToken(plaintext: string): string {
  return createHmac('sha256', 'MESE-Next').update(plaintext, 'utf8').digest('hex');
}

export async function hashStoredPassword(clientToken: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = (await scryptAsync(clientToken, salt, KEYLEN, SCRYPT_OPTS)) as Buffer;
  return `${STORAGE_PREFIX}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

export async function verifyStoredPassword(stored: string, clientToken: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== STORAGE_PREFIX) return false;
  const [, saltB64, hashB64] = parts;
  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(saltB64, 'base64url');
    expected = Buffer.from(hashB64, 'base64url');
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) return false;

  const derived = (await scryptAsync(clientToken, salt, KEYLEN, SCRYPT_OPTS)) as Buffer;
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let ba: Buffer;
  let bb: Buffer;
  try {
    ba = Buffer.from(a, 'hex');
    bb = Buffer.from(b, 'hex');
  } catch {
    return false;
  }
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Compare two client tokens (64-char hex) in constant time. */
export function clientTokensEqual(a: string, b: string): boolean {
  return timingSafeEqualHex(a, b);
}
