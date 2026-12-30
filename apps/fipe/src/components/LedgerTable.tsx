'use client';

import { useCallback, useEffect, useState } from 'react';

type Row = { id: string; delta: number; balanceAfter: number; reason: string; refType: string | null; refId: string | null; createdAt: string };

const REASONS: Record<string, string> = {
  signup_bonus: 'Bônus de cadastro',
  usage: 'Consumo',
  refund: 'Estorno',
  admin_grant: 'Créditos adicionados',
};
const nf = new Intl.NumberFormat('pt-BR');

export function LedgerTable() {
  const [items, setItems] = useState<Row[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (cur: string | null) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/ledger${cur ? `?cursor=${cur}` : ''}`);
      const j = await r.json();
      setItems((prev) => (cur ? [...prev, ...j.items] : j.items));
      setCursor(j.nextCursor);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load(null);
  }, [load]);

  return (
    <div className="space-y-3">
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-[13px]">
          <thead>
            <tr className="border-b border-graphite text-left text-[11px] uppercase tracking-wider text-ash">
              <th className="px-4 py-2.5 font-normal">quando</th>
              <th className="px-2 py-2.5 font-normal">motivo</th>
              <th className="px-2 py-2.5 font-normal">referência</th>
              <th className="px-2 py-2.5 text-right font-normal">valor</th>
              <th className="px-4 py-2.5 text-right font-normal">saldo</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-b border-graphite/60">
                <td className="mono whitespace-nowrap px-4 py-2 text-[12px] text-fog">{new Date(r.createdAt).toLocaleString('pt-BR')}</td>
                <td className="px-2 py-2 text-mist">{REASONS[r.reason] ?? r.reason}</td>
                <td className="mono px-2 py-2 text-[11.5px] text-ash">{r.refId ?? '—'}</td>
                <td className={`mono px-2 py-2 text-right ${r.delta < 0 ? 'text-fog' : 'text-pulse'}`}>
                  {r.delta > 0 ? '+' : ''}
                  {nf.format(r.delta)}
                </td>
                <td className="mono px-4 py-2 text-right text-mist">{nf.format(r.balanceAfter)}</td>
              </tr>
            ))}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-fog">
                  Sem movimentações.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {cursor && (
        <button className="btn-ghost" disabled={loading} onClick={() => load(cursor)}>
          {loading ? 'Carregando…' : 'Carregar mais'}
        </button>
      )}
    </div>
  );
}
