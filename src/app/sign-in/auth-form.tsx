'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export default function AuthForm({ registrationEnabled }: { registrationEnabled: boolean }) {
  const router = useRouter();
  const [register, setRegister] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true); setError('');
    try {
      const response = await fetch('/api/auth/' + (register ? 'register' : 'login'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields),
      });
      if (!response.ok) { const result = await response.json(); throw new Error(result.error ?? 'Sign-in failed.'); }
      router.replace('/'); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to connect.'); }
    finally { setPending(false); }
  }
  return <><form className="account-form" onSubmit={submit}>
    {register && <label>Name<input name="name" autoComplete="name" required maxLength={80}/></label>}
    <label>Email<input name="email" autoComplete="email" type="email" required maxLength={254}/></label>
    <label>Password<input name="password" autoComplete={register ? 'new-password' : 'current-password'} type="password" required minLength={register ? 15 : 1} maxLength={128}/></label>
    {register && <p>Use at least 15 characters.</p>}
    <button className="primary-link" disabled={pending}>{pending ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    <p role="alert">{error}</p>
  </form>{registrationEnabled && <button type="button" className="account-secondary" disabled={pending} onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>}</>;
}
