import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { KeysManager } from '@/components/KeysManager';
import { UsageOverview } from '@/components/UsageChart';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const QUICKSTART = `export FIPE_API_KEY="fipe_…"   # gere ao lado

# 1. catálogo (grátis): marcas de carros
curl "https://fipe.codehall.io/api/v1/marcas?tipo=carros" \\
  -H "Authorization: Bearer $FIPE_API_KEY"

# 2. preço de um código FIPE + ano (1 crédito)
curl "https://fipe.codehall.io/api/v1/precos/004517-9?ano_modelo=2022" \\
  -H "Authorization: Bearer $FIPE_API_KEY"

# 3. histórico mês a mês (1 crédito)
curl "https://fipe.codehall.io/api/v1/precos/004517-9/historico?ano_modelo=2022" \\
  -H "Authorization: Bearer $FIPE_API_KEY"`;

export default async function DashboardOverview() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/dashboard');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-[26px]">Olá{user.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
          <p className="mt-1 text-[14px] text-fog">Gere chaves, acompanhe o consumo e consulte preços.</p>
        </div>
        <Link href="/dashboard/consulta" className="btn-ghost">
          <Search size={15} /> Consultar um preço
        </Link>
      </div>

      <UsageOverview />

      <div className="grid gap-6 lg:grid-cols-2">
        <KeysManager />
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] text-white" style={{ fontWeight: 510 }}>
              Primeiros passos
            </h2>
            <CopyButton value={QUICKSTART} />
          </div>
          <pre className="mono mt-3 overflow-x-auto rounded-lg border border-graphite bg-void p-3 text-[11.5px] leading-relaxed text-fog">
            {QUICKSTART}
          </pre>
          <Link href="/docs" className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-mist hover:text-white">
            Documentação completa <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    </div>
  );
}
