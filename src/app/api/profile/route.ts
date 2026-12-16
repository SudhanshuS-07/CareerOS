import { z } from 'zod';
import { db } from '@/lib/db';
import { currentUser, publicUser } from '@/lib/session';
import { ApiError, handle, json, readJson } from '@/lib/http';

export async function GET() {
  return handle(async () => {
    const user = await currentUser();
    if (!user) throw new ApiError(401, 'Sign in required.');
    return json({ user });
  });
}
export async function PATCH(request: Request) {
  return handle(async () => {
    const user = await currentUser();
    if (!user) throw new ApiError(401, 'Sign in required.');
    const data = await readJson(request, z.object({ name: z.string().trim().min(1).max(80) }).strict());
    return json({ user: await db.user.update({ where: { id: user.id }, data, select: publicUser }) });
  });
}
