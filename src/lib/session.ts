import { cookies } from 'next/headers';
import { db } from './db';
import { digest, newToken, validToken } from './credentials';

const production = process.env.NODE_ENV === 'production';
const cookieName = production ? '__Host-careeros' : 'careeros';
const lifetime = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, secure: production, sameSite: 'lax' as const, path: '/' };
export const publicUser = { id: true, email: true, name: true } as const;

export async function currentUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!validToken(token)) return null;
  const session = await db.session.findUnique({ where: { tokenHash: digest(token) }, select: {
    expiresAt: true, user: { select: publicUser }
  } });
  return session && session.expiresAt > new Date() ? session.user : null;
}

export async function startSession(userId: string) {
  const jar = await cookies();
  const previous = jar.get(cookieName)?.value;
  const token = newToken();
  const expiresAt = new Date(Date.now() + lifetime);
  await db.$transaction(async tx => {
    if (validToken(previous)) await tx.session.deleteMany({ where: { tokenHash: digest(previous) } });
    await tx.session.create({ data: { tokenHash: digest(token), userId, expiresAt } });
  });
  jar.set(cookieName, token, { ...cookieOptions, expires: expiresAt });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (validToken(token)) await db.session.deleteMany({ where: { tokenHash: digest(token) } });
  jar.set(cookieName, '', { ...cookieOptions, maxAge: 0 });
}
