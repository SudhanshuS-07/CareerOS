import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applicationPayload, localDateInput, toIsoDate, mergeApplications, type Application } from '../src/lib/application-form.ts';

function fields(overrides: Record<string, string> = {}) {
  const result = new FormData();
  for (const [key, value] of Object.entries({ company: ' Example ', title: ' Engineer ', status: 'SAVED', ...overrides })) result.set(key, value);
  return result;
}
const row: Application = { id: '1', company: 'Example', title: 'Engineer', status: 'SAVED', deadline: '2026-12-17T09:15:43.000Z', followUpAt: null, url: null, notes: '' };
test('normalizes required fields and clears optional values', () => {
  assert.deepEqual(applicationPayload(fields()), { company: 'Example', title: 'Engineer', status: 'SAVED', notes: '', url: null, deadline: null, followUpAt: null });
});
test('rejects unsafe links, invalid stage and blank required fields', () => {
  for (const override of [{ url: 'javascript:alert(1)' }, { status: 'OTHER' }, { company: ' ' }, { notes: 'x'.repeat(4001) }]) {
    assert.throws(() => applicationPayload(fields(override)));
  }
});
test('local dates round-trip and invalid dates are rejected', () => {
  const local = '2026-12-17T12:30';
  assert.equal(localDateInput(toIsoDate(local)), local);
  assert.throws(() => toIsoDate('2026-02-30T12:30'));
  assert.equal(toIsoDate(''), null);
});
test('unchanged dates preserve the original stored instant', () => {
  assert.equal(applicationPayload(fields({ deadline: localDateInput(row.deadline) }), row).deadline, row.deadline);
});
test('paged results deduplicate by ID without losing updates', () => {
  const updated = { ...row, status: 'APPLIED' as const };
  const second = { ...row, id: '2' };
  assert.deepEqual(mergeApplications([row], [updated, second]), [updated, second]);
});
