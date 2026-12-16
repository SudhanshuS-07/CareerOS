import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import AuthForm from './auth-form';

export default async function SignIn() {
  if (await currentUser()) redirect('/');
  const registrationEnabled = process.env.NODE_ENV !== 'production' || process.env.ALLOW_REGISTRATION === 'true';
  return <main className="account-page"><div className="account-card"><a className="brand" href="/"><span className="brand-mark">C</span>CareerOS</a><h1>Your career workspace</h1><p>Sign in to manage your private career records.</p><AuthForm registrationEnabled={registrationEnabled}/></div></main>;
}
