import { z } from 'zod';
import { ApplicationStatus } from '@prisma/client';

const date = z.iso.datetime({ offset: true }).transform(value => new Date(value)).nullable();
const link = z.string().max(2048).url().refine(value => { try { return ['https:', 'http:'].includes(new URL(value).protocol); } catch { return false; } }, 'Only HTTP(S) links are allowed.').nullable();
export const applicationInput = z.object({
  company: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(160),
  url: link.optional(),
  status: z.enum(ApplicationStatus).optional(),
  deadline: date.optional(),
  followUpAt: date.optional(),
  notes: z.string().max(4000).optional(),
}).strict();
export const applicationUpdate = applicationInput.partial().refine(value => Object.keys(value).length > 0, 'No changes provided.');
