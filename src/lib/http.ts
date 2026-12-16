import { z } from 'zod';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
export function checkOrigin(request: Request) {
  const configured = process.env.APP_ORIGIN ?? (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');
  if (!configured || request.headers.get('origin') !== configured) {
    throw new ApiError(403, 'Request origin not allowed.');
  }
}
export async function readJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  checkOrigin(request);
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    throw new ApiError(415, 'Use application/json.');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, 'Missing request body.');
  const decoder = new TextDecoder();
  let size = 0, raw = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) { await reader.cancel(); throw new ApiError(413, 'Request too large.'); }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } finally { reader.releaseLock(); }
  let input: unknown;
  try { input = JSON.parse(raw); } catch { throw new ApiError(400, 'Invalid JSON.'); }
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError(400, result.error.issues[0]?.message ?? 'Invalid input.');
  return result.data;
}
export async function handle(operation: () => Promise<Response>) {
  try { return await operation(); }
  catch (error) {
    if (error instanceof ApiError) return json({ error: error.message }, error.status);
    // Never log credentials, request bodies or database error details.
    console.error('CareerOS API operation failed.');
    return json({ error: 'The request could not be completed.' }, 500);
  }
}
