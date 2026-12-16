import { db } from './db';
import { digest } from './credentials';
import { ApiError } from './http';

// Fixed windows use atomic database increments; global bounds protect the costly KDF.
export async function throttle(kind: 'login' | 'register', email: string) {
  const windowMs = 15 * 60 * 1000;
  const bucket = Math.floor(Date.now() / windowMs);
  const expiresAt = new Date((bucket + 1) * windowMs);
  for (const [key, limit] of [[kind + ':global:' + bucket, kind === 'login' ? 100 : 25],
    [kind + ':' + digest(email) + ':' + bucket, 8]] as const) {
    const counter = await db.authThrottle.upsert({
      where: { key }, create: { key, expiresAt }, update: { count: { increment: 1 } },
      select: { count: true },
    });
    if (counter.count > limit) throw new ApiError(429, 'Too many attempts. Try again later.');
  }
}
