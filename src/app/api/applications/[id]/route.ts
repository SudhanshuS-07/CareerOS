import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { currentUser } from '@/lib/session';
import { ApiError, checkOrigin, handle, json, readJson } from '@/lib/http';
import { applicationUpdate } from '@/lib/application-input';

type Context = { params: Promise<{ id: string }> };
async function ownership(context: Context) {
  const user = await currentUser();
  if (!user) throw new ApiError(401, 'Sign in required.');
  return { id_ownerId: { id: (await context.params).id, ownerId: user.id } };
}
export async function GET(_request: Request, context: Context) {
  return handle(async () => {
    const where = await ownership(context);
    const application = await db.application.findUnique({ where, include: { events: { orderBy: { createdAt: 'desc' } } } });
    if (!application) throw new ApiError(404, 'Application not found.');
    return json({ application });
  });
}
export async function PATCH(request: Request, context: Context) {
  return handle(async () => {
    const where = await ownership(context);
    const data = await readJson(request, applicationUpdate);
    try {
      const application = await db.$transaction(async tx => {
        const previous = await tx.application.findUnique({ where });
        if (!previous) throw new ApiError(404, 'Application not found.');
        return tx.application.update({ where, data: {
          ...data,
          ...(data.status && data.status !== previous.status ? { events: { create: { fromStatus: previous.status, toStatus: data.status } } } : {}),
        } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      return json({ application });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') throw new ApiError(409, 'Concurrent change. Retry the update.');
      throw error;
    }
  });
}
export async function DELETE(request: Request, context: Context) {
  return handle(async () => {
    checkOrigin(request);
    const where = await ownership(context);
    const result = await db.application.deleteMany({ where: where.id_ownerId });
    if (!result.count) throw new ApiError(404, 'Application not found.');
    return json({ ok: true });
  });
}
