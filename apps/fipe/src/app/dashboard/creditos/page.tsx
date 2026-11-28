import { redirect } from 'next/navigation';
import { LedgerTable } from '@/components/LedgerTable';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function CreditosPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/dashboard');
  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-[26px]">Créditos</h1>
        <p className="mt-1 text-[14px] text-fog">
          Saldo atual: <span className="text-mist">{user.credits.toLocaleString('pt-BR')}</span>. Cada débito aponta para o request id
          que o gerou (veja em Uso e auditoria).
        </p>
      </div>
      <div className="card p-4 text-[13.5px] leading-relaxed text-fog">
        1 crédito por preço, por histórico, por página de busca e por item encontrado no lote. Catálogo (marcas, modelos, anos),
        meses, saldo, auditoria e a consulta pelo painel são grátis.
      </div>
      <LedgerTable />
    </div>
  );
}
