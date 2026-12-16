import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/credentials';
import { startSession, endSession, currentUser, publicUser } from '@/lib/session';
import { ApiError, checkOrigin, handle, json, readJson } from '@/lib/http';
import { throttle } from '@/lib/throttle';

export const runtime = 'nodejs';
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
}).strict();
const registration = credentials.extend({
  password: z.string().min(15).max(128),
  name: z.string().trim().min(1).max(80),
}).strict();

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  return handle(async () => {
    const { action } = await context.params;
    checkOrigin(request);
    if (action === 'logout') { await endSession(); return json({ ok: true }); }
    if (action === 'register') {
      if (process.env.NODE_ENV === 'production' && process.env.ALLOW_REGISTRATION !== 'true') {
        throw new ApiError(403, 'Registration is disabled.');
      }
      const { email, password, name } = await readJson(request, registration);
      await throttle('register', email);
      const passwordHash = await hashPassword(password);
      try {
        const user = await db.user.create({ data: { email, name, passwordHash }, select: publicUser });
        await startSession(user.id);
        return json({ user }, 201);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ApiError(409, 'Unable to register with these details.');
        }
        throw error;
      }
    }
    if (action === 'login') {
      const { email, password } = await readJson(request, credentials);
      await throttle('login', email);
      const user = await db.user.findUnique({ where: { email }, select: { ...publicUser, passwordHash: true } });
      if (!(await verifyPassword(password, user?.passwordHash ?? null)) || !user) {
        throw new ApiError(401, 'Invalid email or password.');
      }
      await startSession(user.id);
      return json({ user: { id: user.id, name: user.name, email: user.email } });
    }
    throw new ApiError(404, 'Not found.');
  });
}

export async function GET(_request: Request, context: { params: Promise<{ action: string }> }) {
  return handle(async () => {
    if ((await context.params).action !== 'session') throw new ApiError(404, 'Not found.');
    return json({ user: await currentUser() });
  });
}
