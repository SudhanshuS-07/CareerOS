import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';

const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
let inFlight = 0;
async function derive(password: string, salt: Buffer): Promise<Buffer> {
  if (inFlight >= 4) throw new Error('Credential service busy');
  inFlight++;
  try { return await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, options, (error, key) => error ? reject(error) : resolve(key));
  }); } finally { inFlight--; }
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return 'scrypt-v1:' + salt.toString('hex') + ':' + (await derive(password, salt)).toString('hex');
}
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const match = /^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{64})$/.exec(stored ?? '');
  const salt = match ? Buffer.from(match[1], 'hex') : Buffer.alloc(16);
  const expected = match ? Buffer.from(match[2], 'hex') : Buffer.alloc(32);
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, expected) && Boolean(match);
}
export function newToken() { return randomBytes(32).toString('base64url'); }
export function digest(value: string) { return createHash('sha256').update(value).digest('hex'); }
export function validToken(value: string | undefined): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
}
