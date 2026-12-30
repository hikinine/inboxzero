import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Compass } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { KeysManager } from '@/components/KeysManager';
import { UsageOverview } from '@/components/UsageChart';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const QUICKSTART = `export CNPJ_API_KEY="cnpj_…"   # gere ao lado

# 1. enriquecer um CNPJ (1 crédito)
curl https://cnpj.codehall.io/api/v1/empresas/47960950000121 \\
  -H "Authorization: Bearer $CNPJ_API_KEY"

# 2. contar leads de um filtro (grátis)
curl -G https://cnpj.codehall.io/api/v1/prospeccao/contagem \\
  -H "Authorization: Bearer $CNPJ_API_KEY" -d uf=BA -d divisao=56

# 3. baixar os leads (1 crédito por lead)
curl -G https://cnpj.codehall.io/api/v1/prospeccao \\
  -H "Authorization: Bearer $CNPJ_API_KEY" -d uf=BA -d divisao=56 -d por_pagina=10`;

export default async function DashboardOverview() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/dashboard');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-[26px]">Olá{user.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
          <p className="mt-1 text-[14px] text-fog">Gere chaves, acompanhe o consumo e explore a base.</p>
        </div>
        <a href="/explorer" className="btn-ghost">
          <Compass size={15} /> Abrir o explorador
        </a>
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
