// Run against an isolated local instance and disposable local database only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = process.env.TEST_ORIGIN ?? 'http://localhost:3000';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Use a disposable local server.');
async function request(path: string, options: { method?: string; cookie?: string; body?: unknown; origin?: string } = {}) {
  return fetch(base + path, {
    method: options.method ?? 'GET',
    headers: { Origin: options.origin ?? base, ...(options.cookie ? { Cookie: options.cookie } : {}),
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    redirect: 'manual',
  });
}
test('authentication, ownership, validation and status events', async () => {
  const password = 'test-only local credential ' + randomUUID();
  async function register(name: string) {
    const email = randomUUID() + '@example.test';
    const r = await request('/api/auth/register', { method: 'POST', body: { name, email, password } });
    assert.equal(r.status, 201);
    const cookie = r.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie);
    assert.match(r.headers.get('set-cookie') ?? '', /httponly/i);
    return { cookie, email };
  }
  assert.equal((await request('/api/applications')).status, 401);
  const a = await register('Test A'), b = await register('Test B');
  assert.equal((await request('/api/profile', { cookie: a.cookie })).status, 200);
  assert.equal((await request('/api/profile', { cookie: a.cookie, method: 'PATCH', body: { name: 'Changed' }, origin: 'https://cross-origin.example' })).status, 403);
  assert.equal((await request('/api/applications', { cookie: a.cookie, method: 'POST', body: { company: '', title: 'Engineer' } })).status, 400);
  const created = await request('/api/applications', { cookie: a.cookie, method: 'POST', body: { company: 'Test Co', title: 'Engineer' } });
  assert.equal(created.status, 201);
  const { application } = await created.json();
  const path = '/api/applications/' + application.id;
  assert.equal((await request(path, { cookie: b.cookie })).status, 404);
  assert.equal((await request(path, { cookie: b.cookie, method: 'PATCH', body: { status: 'APPLIED' } })).status, 404);
  assert.equal((await request(path, { cookie: b.cookie, method: 'DELETE' })).status, 404);
  assert.equal((await request(path, { cookie: a.cookie, method: 'PATCH', body: { status: 'APPLIED' } })).status, 200);
  const detail = await (await request(path, { cookie: a.cookie })).json();
  assert.equal(detail.application.status, 'APPLIED');
  assert.equal(detail.application.events.length, 2);
  assert.equal((await request('/api/auth/logout', { cookie: a.cookie, method: 'POST' })).status, 200);
  assert.equal((await request(path, { cookie: a.cookie })).status, 401);
  const login = await request('/api/auth/login', { method: 'POST', body: { email: a.email, password } });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie);
  assert.equal((await request(path, { cookie, method: 'DELETE' })).status, 200);
});
