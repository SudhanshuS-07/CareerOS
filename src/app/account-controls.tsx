'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export default function AccountControls({ name, email }: { name: string | null; email: string }) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function request(path: string, method: string, body?: unknown) {
    setBusy(true); setMessage('');
    try {
      const result = await fetch(path, { method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
      if (!result.ok) throw new Error((await result.json()).error ?? 'Request failed.');
      if (path.endsWith('logout')) { router.replace('/sign-in'); router.refresh(); }
      else { setMessage('Profile updated.'); router.refresh(); }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to connect.'); }
    finally { setBusy(false); }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy) void request('/api/profile', 'PATCH', { name: new FormData(event.currentTarget).get('name') });
  }
  return <section className="panel account-panel" aria-labelledby="account-title"><h2 id="account-title">Your account</h2><p>{email}</p><form className="account-form" onSubmit={save}><label>Display name<input name="name" defaultValue={name ?? ''} required maxLength={80}/></label><button className="primary-link" disabled={busy}>Save profile</button></form><button className="account-secondary" disabled={busy} onClick={() => void request('/api/auth/logout', 'POST')}>Sign out</button><p role="status">{message}</p></section>;
}
