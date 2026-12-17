export const statuses = ['SAVED', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'] as const;
export type ApplicationStatus = typeof statuses[number];
export const statusLabels: Record<ApplicationStatus, string> = {
  SAVED: 'Saved', APPLIED: 'Applied', INTERVIEW: 'Interview', OFFER: 'Offer',
  REJECTED: 'Rejected', WITHDRAWN: 'Withdrawn',
};
export type Application = {
  id: string; company: string; title: string; url: string | null; status: ApplicationStatus;
  deadline: string | null; followUpAt: string | null; notes: string;
};
export function localDateInput(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-') +
    'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}
export function toIsoDate(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || localDateInput(date.toISOString()) !== value) {
    throw new Error('Choose a valid local date and time.');
  }
  return date.toISOString();
}
export function applicationPayload(fields: FormData, original?: Application) {
  const read = (name: string) => String(fields.get(name) ?? '');
  const company = read('company').trim(), title = read('title').trim();
  const status = read('status');
  const notes = read('notes'), url = read('url').trim();
  if (!company || !title || company.length > 160 || title.length > 160) throw new Error('Enter a company and role of up to 160 characters.');
  if (!statuses.includes(status as ApplicationStatus)) throw new Error('Select a valid status.');
  if (notes.length > 4000 || url.length > 2048) throw new Error('Notes or link exceeds its length limit.');
  if (url) {
    let parsed: URL;
    try { parsed = new URL(url); } catch { throw new Error('Enter a valid job link.'); }
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Use an HTTP or HTTPS job link.');
  }
  // Preserve the original instant when an existing date is not edited, including seconds.
  const date = (key: 'deadline' | 'followUpAt') => {
    const value = read(key);
    return original && value === localDateInput(original[key]) ? original[key] : toIsoDate(value);
  };
  return { company, title, status: status as ApplicationStatus, notes, url: url || null,
    deadline: date('deadline'), followUpAt: date('followUpAt') };
}
export function mergeApplications(existing: Application[], incoming: Application[]) {
  const map = new Map(existing.map(item => [item.id, item]));
  for (const item of incoming) map.set(item.id, item);
  return [...map.values()];
}
