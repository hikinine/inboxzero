import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BrandMark } from '@/components/BrandMark';
import { DashboardNav } from '@/components/DashboardNav';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/dashboard');

  return (
    <div className="mx-auto flex min-h-screen max-w-page gap-8 px-4 py-6 sm:px-6">
      <aside className="hidden w-52 shrink-0 flex-col sm:flex">
        <Link href="/" className="mb-6 flex items-center gap-2 px-3 text-[15px] text-white" style={{ fontWeight: 510 }}>
          <BrandMark size={19} /> FIPE Data
        </Link>
        <DashboardNav />
        <div className="card mt-auto p-3">
          <div className="text-[11px] uppercase tracking-wider text-ash">Créditos</div>
          <div className="display mt-1 text-[26px]">{user.credits.toLocaleString('pt-BR')}</div>
          <div className="mt-1 truncate text-[12px] text-ash">{user.email}</div>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <div className="mb-5 flex items-center justify-between sm:hidden">
          <Link href="/" className="flex items-center gap-2 text-white" style={{ fontWeight: 510 }}>
            <BrandMark size={18} /> FIPE Data
          </Link>
          <span className="mono text-[12px] text-fog">{user.credits.toLocaleString('pt-BR')} créditos</span>
        </div>
        {children}
      </main>
    </div>
  );
}
