import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getSessionUser()) {
    const next = (await searchParams).next;
    redirect(next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard');
  }
  return <AuthForm mode="login" />;
}
