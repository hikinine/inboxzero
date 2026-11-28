'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Activity, BookOpen, Coins, History, LayoutDashboard, LogOut, Search, ShieldCheck } from 'lucide-react';

const LINKS = [
  { href: '/dashboard', label: 'Visão geral', icon: LayoutDashboard },
  { href: '/dashboard/consulta', label: 'Consulta', icon: Search },
  { href: '/dashboard/uso', label: 'Uso e auditoria', icon: History },
  { href: '/dashboard/creditos', label: 'Créditos', icon: Coins },
  { href: '/dashboard/eventos', label: 'Eventos da conta', icon: ShieldCheck },
  { href: '/docs', label: 'Documentação', icon: BookOpen },
  { href: '/status', label: 'Cobertura da base', icon: Activity, plain: true },
];

export function DashboardNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  const cls = (active: boolean) =>
    `flex items-center gap-2 rounded-md px-3 py-2 text-[13.5px] transition ${active ? 'bg-white/[0.06] text-white' : 'text-fog hover:bg-white/[0.03] hover:text-mist'}`;

  return (
    <nav className="flex flex-col gap-0.5">
      {LINKS.map((l) =>
        l.plain ? (
          <a key={l.href} href={l.href} className={cls(false)}>
            <l.icon size={15} />
            {l.label}
          </a>
        ) : (
          <Link key={l.href} href={l.href} className={cls(pathname === l.href)}>
            <l.icon size={15} className={pathname === l.href ? 'text-brand' : ''} />
            {l.label}
          </Link>
        ),
      )}
      <button onClick={logout} className={`${cls(false)} mt-2`}>
        <LogOut size={15} />
        Sair
      </button>
    </nav>
  );
}
