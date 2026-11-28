'use client';

import { Fragment, useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

type Row = {
  id: string;
  createdAt: string;
  source: 'API' | 'EXPLORER';
  method: string;
  endpoint: string;
  params: Record<string, unknown> | null;
  status: number;
  errorCode: string | null;
  results: number;
  credits: number;
  durationMs: number | null;
  ip: string | null;
  userAgent: string | null;
  apiKey: { name: string; prefix: string } | null;
};

const nf = new Intl.NumberFormat('pt-BR');

function fmtParams(p: Record<string, unknown> | null): string {
  if (!p) return '';
  return Object.entries(p)
    .filter(([k]) => !k.startsWith('_l_'))
    .map(([k, v]) => `${k}=${Array.isArray(v) ? v.join(',') : String(v)}`)
    .join(' ');
}

export function RequestsTable() {
  const [items, setItems] = useState<Row[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [source, setSource] = useState('');
  const [q, setQ] = useState('');
  const [erros, setErros] = useState(false);

  const load = useCallback(
    async (reset: boolean, cur: string | null) => {
      setLoading(true);
      const qs = new URLSearchParams();
      if (!reset && cur) qs.set('cursor', cur);
      if (source) qs.set('source', source);
      if (q) qs.set('q', q);
      if (erros) qs.set('erros', '1');
      try {
        const r = await fetch(`/api/requests?${qs}`);
        const j = await r.json();
        setItems((prev) => (reset ? j.items : [...prev, ...j.items]));
        setCursor(j.nextCursor);
      } finally {
        setLoading(false);
      }
    },
    [source, q, erros],
  );

  useEffect(() => {
    const t = setTimeout(() => load(true, null), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input !w-64 !py-2" placeholder="Filtrar rota (ex.: prospeccao)" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input !w-44 !py-2" value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="">API e explorador</option>
          <option value="API">Só API</option>
          <option value="EXPLORER">Só explorador</option>
        </select>
        <label className="flex items-center gap-2 text-[13px] text-fog">
          <input type="checkbox" checked={erros} onChange={(e) => setErros(e.target.checked)} /> só erros
        </label>
        <a href="/docs#uso" className="ml-auto text-[12.5px] text-ash hover:text-fog">
          Também via GET /v1/uso
        </a>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-[13px]">
          <thead>
            <tr className="border-b border-graphite text-left text-[11px] uppercase tracking-wider text-ash">
              <th className="w-6 px-3 py-2.5" />
              <th className="px-2 py-2.5 font-normal">quando</th>
              <th className="px-2 py-2.5 font-normal">rota</th>
              <th className="px-2 py-2.5 font-normal">origem</th>
              <th className="px-2 py-2.5 font-normal">status</th>
              <th className="px-2 py-2.5 text-right font-normal">registros</th>
              <th className="px-2 py-2.5 text-right font-normal">créditos</th>
              <th className="px-3 py-2.5 text-right font-normal">ms</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <Fragment key={r.id}>
                <tr
                  className="cursor-pointer border-b border-graphite/60 hover:bg-white/[0.02]"
                  onClick={() => setOpen(open === r.id ? null : r.id)}
                >
                  <td className="px-3 py-2 text-ash">{open === r.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                  <td className="mono whitespace-nowrap px-2 py-2 text-[12px] text-fog">
                    {new Date(r.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="px-2 py-2">
                    <div className="mono text-[12px] text-mist">{r.endpoint}</div>
                    <div className="mono max-w-[360px] truncate text-[11px] text-ash">{fmtParams(r.params)}</div>
                  </td>
                  <td className="px-2 py-2 text-[12px] text-fog">{r.apiKey ? r.apiKey.name : r.source === 'EXPLORER' ? 'explorador' : '—'}</td>
                  <td className={`mono px-2 py-2 text-[12px] ${r.status >= 400 ? 'text-coral' : 'text-pulse'}`}>
                    {r.status}
                    {r.errorCode ? <span className="ml-1 text-ash">{r.errorCode}</span> : null}
                  </td>
                  <td className="mono px-2 py-2 text-right text-[12px] text-fog">{nf.format(r.results)}</td>
                  <td className="mono px-2 py-2 text-right text-[12px] text-mist">{r.credits ? `−${nf.format(r.credits)}` : '0'}</td>
                  <td className="mono px-3 py-2 text-right text-[12px] text-ash">{r.durationMs ?? '—'}</td>
                </tr>
                {open === r.id && (
                  <tr className="border-b border-graphite/60 bg-void/60">
                    <td />
                    <td colSpan={7} className="px-2 py-3">
                      <div className="grid gap-3 text-[12px] sm:grid-cols-2">
                        <div>
                          <div className="text-ash">request id</div>
                          <div className="mono text-mist">{r.id}</div>
                          <div className="mt-2 text-ash">chave</div>
                          <div className="mono text-mist">{r.apiKey ? `${r.apiKey.name} · ${r.apiKey.prefix}…` : 'sessão no explorador'}</div>
                          <div className="mt-2 text-ash">IP · user-agent</div>
                          <div className="mono break-all text-fog">
                            {r.ip ?? '—'} · {r.userAgent ?? '—'}
                          </div>
                        </div>
                        <div>
                          <div className="text-ash">parâmetros</div>
                          <pre className="mono mt-1 overflow-x-auto rounded border border-graphite bg-void p-2 text-[11.5px] text-fog">
                            {JSON.stringify(r.params ?? {}, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-10 text-center text-fog">
                  Nenhuma requisição ainda. Gere uma chave na visão geral e faça a primeira chamada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {cursor && (
        <button className="btn-ghost" disabled={loading} onClick={() => load(false, cursor)}>
          {loading ? 'Carregando…' : 'Carregar mais'}
        </button>
      )}
    </div>
  );
}
