import { PrismaClient } from '@prisma/client';

const globalDb = globalThis as unknown as { careerosDb?: PrismaClient };
export const db = globalDb.careerosDb ?? new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalDb.careerosDb = db;
