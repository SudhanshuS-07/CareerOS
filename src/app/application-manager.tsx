'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { applicationPayload, localDateInput, mergeApplications, statuses, statusLabels, type Application } from '@/lib/application-form';

type Page = { applications: Application[]; nextCursor: string | null };
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api/applications' + path, { cache: 'no-store', ...options });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(response.status === 401 ? 'Your session expired. Sign in again before continuing.' : result?.error ?? 'Request could not be completed.');
  if (!result) throw new Error('Unexpected server response.');
  return result as T;
}
const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Unable to connect.';
const dateLabel = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
function safeLink(value: string | null) {
  try { return value && ['http:', 'https:'].includes(new URL(value).protocol) ? value : null; }
  catch { return null; }
}

export default function ApplicationManager() {
  const [rows, setRows] = useState<Application[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<Application | 'new' | null>(null);
  const [removing, setRemoving] = useState<Application | null>(null);
  const lock = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const add = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    request<Page>('', { signal: controller.signal }).then(page => {
      if (!controller.signal.aborted) { setRows(page.applications); setCursor(page.nextCursor); setLoaded(true); }
    }).catch(err => { if (!controller.signal.aborted) setError(errorMessage(err)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  useEffect(() => { if (editor) form.current?.querySelector('input')?.focus(); }, [editor]);

  async function load(more = false) {
    if (lock.current || (more && !cursor)) return;
    lock.current = true; setLoading(true); setError('');
    try {
      const page = await request<Page>(more ? '?cursor=' + encodeURIComponent(cursor!) : '');
      setRows(previous => more ? mergeApplications(previous, page.applications) : page.applications);
      setCursor(page.nextCursor); setLoaded(true);
    } catch (err) { setError(errorMessage(err)); }
    finally { lock.current = false; setLoading(false); }
  }
  async function mutate(action: () => Promise<unknown>, message: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setNotice('');
    try {
      await action();
      setEditor(null); setRemoving(null); setNotice(message);
      try {
        const page = await request<Page>('');
        setRows(page.applications); setCursor(page.nextCursor); setLoaded(true);
      } catch {
        setRows([]); setCursor(null); setLoaded(false);
        setError('Change saved, but the list could not be refreshed. Select Retry.');
      }
    } catch (err) { setError(errorMessage(err)); }
    finally { lock.current = false; setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !editor) return;
    const existing = editor === 'new' ? undefined : editor;
    try {
      const body = applicationPayload(new FormData(event.currentTarget), existing);
      void mutate(() => request(existing ? '/' + encodeURIComponent(existing.id) : '', {
        method: existing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }), existing ? 'Application updated.' : 'Application added.');
    } catch (err) { setError(errorMessage(err)); }
  }
  const disabled = loading || busy;
  const item = editor === 'new' ? undefined : editor ?? undefined;
  function closeEditor() { setEditor(null); setError(''); add.current?.focus(); }
  return <div className="application-manager" aria-busy={disabled}>
    <div className="application-toolbar">
      <p>{loaded ? rows.length + (cursor ? ' loaded' : ' applications') : 'Your private records'}</p>
      <div className="application-actions">
        <button className="application-quiet" disabled={disabled || !!editor || !!removing} onClick={() => void load()}>Refresh</button>
        <button ref={add} className="primary-link" disabled={disabled || !!editor || !!removing} onClick={() => { setEditor('new'); setError(''); setNotice(''); }}>+ Add application</button>
      </div>
    </div>
    {editor && <form ref={form} key={item?.id ?? 'new'} className="application-form" onSubmit={submit}>
      <h3>{item ? 'Edit application' : 'New application'}</h3>
      <fieldset disabled={busy}>
        <div className="application-fields">
          <label>Company<input name="company" required maxLength={160} defaultValue={item?.company}/></label>
          <label>Role<input name="title" required maxLength={160} defaultValue={item?.title}/></label>
          <label>Status<select name="status" defaultValue={item?.status ?? 'SAVED'}>{statuses.map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
          <label>Job link (optional)<input type="url" name="url" maxLength={2048} defaultValue={item?.url ?? ''}/></label>
          <label>Deadline (local time)<input type="datetime-local" name="deadline" defaultValue={localDateInput(item?.deadline ?? null)}/></label>
          <label>Follow-up (local time)<input type="datetime-local" name="followUpAt" defaultValue={localDateInput(item?.followUpAt ?? null)}/></label>
          <label className="application-wide">Notes<textarea name="notes" rows={4} maxLength={4000} defaultValue={item?.notes ?? ''}/></label>
        </div>
        <div className="application-actions"><button className="primary-link" type="submit">{busy ? 'Saving…' : 'Save application'}</button><button className="application-quiet" type="button" onClick={closeEditor}>Cancel</button></div>
      </fieldset>
    </form>}
    {removing && <div className="application-form" role="group" aria-labelledby="delete-title">
      <h3 id="delete-title">Delete {removing.title} at {removing.company}?</h3>
      <p>This permanently removes the application and its related history and interview records.</p>
      <div className="application-actions"><button className="application-danger" disabled={busy} onClick={() => void mutate(() => request('/' + encodeURIComponent(removing.id), { method: 'DELETE' }), 'Application deleted.')}>Delete permanently</button><button className="application-quiet" disabled={busy} onClick={() => setRemoving(null)}>Cancel</button></div>
    </div>}
    <p role="status" className="application-notice">{loading ? 'Loading applications…' : notice}</p>
    {error && <div role="alert" className="application-error">{error}{!loaded && !disabled && <button className="application-quiet" onClick={() => void load()}>Retry</button>}</div>}
    {loaded && rows.length === 0 && !loading && <div className="empty-state"><h3>No applications yet</h3><p>Save an opportunity to start tracking your search.</p></div>}
    <ul className="application-list">
      {rows.map(row => <li key={row.id}>
        <div className="application-row-heading"><div><h3>{row.title}</h3><p>{row.company}</p></div><span className="application-status" data-stage={row.status}>{statusLabels[row.status]}</span></div>
        {(row.deadline || row.followUpAt) && <dl className="application-dates">{row.deadline && <div><dt>Deadline</dt><dd>{dateLabel(row.deadline)}</dd></div>}{row.followUpAt && <div><dt>Follow-up</dt><dd>{dateLabel(row.followUpAt)}</dd></div>}</dl>}
        {row.notes && <p className="application-notes">{row.notes}</p>}
        <div className="application-actions">{safeLink(row.url) && <a className="application-quiet" href={safeLink(row.url)!} target="_blank" rel="noopener noreferrer">Job link ↗</a>}
          <button className="application-quiet" disabled={disabled || !!editor || !!removing} onClick={() => { setEditor(row); setError(''); setNotice(''); }}>Edit<span className="sr-only"> {row.title} at {row.company}</span></button>
          <button className="application-quiet" disabled={disabled || !!editor || !!removing} onClick={() => { setRemoving(row); setError(''); setNotice(''); }}>Delete<span className="sr-only"> {row.title} at {row.company}</span></button>
        </div>
      </li>)}
    </ul>
    {cursor && <button className="application-quiet" disabled={disabled || !!editor || !!removing} onClick={() => void load(true)}>Load more applications</button>}
  </div>;
}
