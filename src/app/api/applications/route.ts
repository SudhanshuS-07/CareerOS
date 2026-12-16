import { db } from '@/lib/db';
import { currentUser } from '@/lib/session';
import { ApiError, handle, json, readJson } from '@/lib/http';
import { applicationInput } from '@/lib/application-input';

export async function GET(request: Request) {
  return handle(async () => {
    const user = await currentUser();
    if (!user) throw new ApiError(401, 'Sign in required.');
    const cursor = new URL(request.url).searchParams.get('cursor');
    if (cursor && !(await db.application.findUnique({ where: { id_ownerId: { id: cursor, ownerId: user.id } }, select: { id: true } }))) {
      throw new ApiError(400, 'Invalid cursor.');
    }
    const rows = await db.application.findMany({
      where: { ownerId: user.id }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 51,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    const applications = rows.slice(0, 50);
    return json({ applications, nextCursor: rows.length > 50 ? applications[49].id : null });
  });
}
export async function POST(request: Request) {
  return handle(async () => {
    const user = await currentUser();
    if (!user) throw new ApiError(401, 'Sign in required.');
    const data = await readJson(request, applicationInput);
    const application = await db.application.create({
      data: { ...data, ownerId: user.id, events: { create: { toStatus: data.status ?? 'SAVED' } } },
    });
    return json({ application }, 201);
  });
}
