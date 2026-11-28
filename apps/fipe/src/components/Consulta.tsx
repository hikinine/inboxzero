'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const TIPOS: [string, string][] = [
  ['carros', 'Carros'],
  ['motos', 'Motos'],
  ['caminhoes', 'Caminhões'],
];

async function api<T = any>(path: string, params: Record<string, string | number | undefined>): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '') as [string, string][]);
  const r = await fetch(`/api/x/${path}?${qs}`);
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) {
    location.href = '/login?next=/dashboard/consulta';
    throw new Error('login');
  }
  if (!r.ok) throw new Error(j.erro || j.error?.message || `HTTP ${r.status}`);
  return j;
}

type Preco = { codigo_fipe: string; marca_nome: string; modelo_nome: string; ano_modelo: number; combustivel: string; valor: number; ano: string; tipo: number; marca: number; modelo: number };

function anoLabel(a: number) {
  return a === 32000 ? '0 km' : String(a);
}

function Chart({ serie }: { serie: { mes: string; valor: number }[] }) {
  const w = 640;
  const h = 200;
  const p = 12;
  const vals = serie.map((s) => s.valor);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const pts = serie.map((s, i) => [p + (i * (w - 2 * p)) / Math.max(1, serie.length - 1), h - p - ((s.valor - min) / span) * (h - 2 * p)] as const);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-52 w-full" onMouseLeave={() => setHover(null)} role="img" aria-label="Histórico de preço">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={p} x2={w - p} y1={h * f} y2={h * f} stroke="var(--color-graphite)" strokeDasharray="3 5" />
        ))}
        <path d={pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ')} fill="none" stroke="var(--color-acid-lime)" strokeWidth="2.4" strokeLinejoin="round" />
        {pts.map(([x, y], i) => (
          <g key={i} onMouseEnter={() => setHover(i)}>
            <rect x={x - (w / serie.length) / 2} y={0} width={w / serie.length} height={h} fill="transparent" />
            <circle cx={x} cy={y} r={hover === i ? 5 : 3} fill="var(--color-acid-lime)" />
          </g>
        ))}
      </svg>
      {hover != null && (
        <div className="mono pointer-events-none absolute right-2 top-2 rounded border border-graphite bg-obsidian px-2 py-1 text-[11.5px] text-mist">
          {serie[hover].mes}: {brl.format(serie[hover].valor)}
        </div>
      )}
      <div className="mono flex justify-between text-[10.5px] text-ash">
        <span>{serie[0]?.mes}</span>
        <span>{serie[serie.length - 1]?.mes}</span>
      </div>
    </div>
  );
}

export function Consulta() {
  const [tipo, setTipo] = useState('carros');
  const [marcas, setMarcas] = useState<any[]>([]);
  const [marca, setMarca] = useState('');
  const [modelos, setModelos] = useState<any[]>([]);
  const [modelo, setModelo] = useState('');
  const [filtroModelo, setFiltroModelo] = useState('');
  const [anos, setAnos] = useState<Preco[]>([]);
  const [sel, setSel] = useState<Preco | null>(null);
  const [hist, setHist] = useState<{ mes: string; valor: number }[] | null>(null);
  const [ref, setRef] = useState<string>('');
  const [erro, setErro] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [busca, setBusca] = useState<{ total: number; itens: Preco[] } | null>(null);

  useEffect(() => {
    setMarcas([]);
    setMarca('');
    setModelos([]);
    setModelo('');
    setAnos([]);
    setSel(null);
    api('marcas', { tipo })
      .then((r) => {
        setMarcas(r.itens);
        setRef(r.referencia?.mes ?? '');
      })
      .catch((e) => setErro(e.message));
  }, [tipo]);

  useEffect(() => {
    setModelos([]);
    setModelo('');
    setAnos([]);
    setSel(null);
    if (marca) api('modelos', { tipo, marca }).then((r) => setModelos(r.itens)).catch((e) => setErro(e.message));
  }, [marca, tipo]);

  useEffect(() => {
    setAnos([]);
    setSel(null);
    if (modelo) api('anos', { tipo, marca, modelo }).then((r) => setAnos(r.itens)).catch((e) => setErro(e.message));
  }, [modelo, marca, tipo]);

  async function escolher(p: Preco) {
    setSel(p);
    setHist(null);
    setErro(null);
    try {
      const r = await api('historico', { codigo_fipe: p.codigo_fipe, ano_modelo: p.ano_modelo, combustivel: p.combustivel });
      setHist(r.serie.map((x: any) => ({ mes: x.mes, valor: Number(x.valor) })));
    } catch (e: any) {
      setErro(e.message);
    }
  }

  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setErro(null);
    try {
      const r = await api('busca', { q: q.trim(), por_pagina: 30 });
      setBusca({ total: r.total, itens: r.itens });
    } catch (err: any) {
      setErro(err.message);
    }
  }

  const modelosFiltrados = useMemo(() => {
    const f = filtroModelo.trim().toLowerCase();
    return f ? modelos.filter((m) => m.nome.toLowerCase().includes(f)) : modelos;
  }, [modelos, filtroModelo]);

  const variacao = hist && hist.length > 1 ? ((hist[hist.length - 1].valor - hist[0].valor) / hist[0].valor) * 100 : null;

  return (
    <div className="space-y-5">
      <form onSubmit={buscar} className="flex gap-2">
        <input className="input" placeholder="Buscar por nome: onix lt 2022, cg 160, atego…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary shrink-0">
          <Search size={15} /> Buscar
        </button>
      </form>

      {busca && (
        <div className="card overflow-x-auto">
          <div className="flex items-center justify-between border-b border-graphite px-4 py-2 text-[12px] text-ash">
            <span>
              {busca.total.toLocaleString('pt-BR')} resultado(s){busca.total > busca.itens.length ? ` · mostrando ${busca.itens.length}` : ''}
            </span>
            <button className="hover:text-fog" onClick={() => setBusca(null)}>
              fechar
            </button>
          </div>
          <table className="w-full min-w-[620px] text-[13px]">
            <tbody>
              {busca.itens.map((p) => (
                <tr key={p.codigo_fipe + p.ano} className="cursor-pointer border-b border-graphite/60 hover:bg-white/[0.02]" onClick={() => escolher(p)}>
                  <td className="px-4 py-2">
                    <div className="text-mist">{p.modelo_nome}</div>
                    <div className="mono text-[11px] text-ash">
                      {p.marca_nome} · {p.codigo_fipe}
                    </div>
                  </td>
                  <td className="px-2 py-2 text-fog">
                    {anoLabel(p.ano_modelo)} · {p.combustivel}
                  </td>
                  <td className="mono px-4 py-2 text-right text-white">{brl.format(p.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card p-4">
        <div className="flex flex-wrap gap-1.5">
          {TIPOS.map(([k, l]) => (
            <button key={k} onClick={() => setTipo(k)} className={`rounded-md px-3 py-1.5 text-[13px] ${tipo === k ? 'bg-white/10 text-white' : 'text-fog hover:bg-white/5'}`}>
              {l}
            </button>
          ))}
          {ref && <span className="mono ml-auto self-center text-[11.5px] text-ash">tabela de {ref}</span>}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div>
            <label className="label">Marca</label>
            <select className="input !py-2" value={marca} onChange={(e) => setMarca(e.target.value)}>
              <option value="">{marcas.length ? 'Escolha a marca' : 'Carregando…'}</option>
              {marcas.map((m) => (
                <option key={m.codigo} value={m.codigo}>
                  {m.nome} ({m.modelos})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Modelo</label>
            <input className="input mb-1.5 !py-1.5 text-[12.5px]" placeholder="filtrar modelos…" value={filtroModelo} onChange={(e) => setFiltroModelo(e.target.value)} disabled={!modelos.length} />
            <select className="input !py-2" value={modelo} onChange={(e) => setModelo(e.target.value)} disabled={!modelos.length}>
              <option value="">{marca ? (modelos.length ? `${modelosFiltrados.length} modelos` : 'Carregando…') : '—'}</option>
              {modelosFiltrados.map((m) => (
                <option key={m.codigo} value={m.codigo}>
                  {m.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Ano-modelo</label>
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {anos.map((a) => (
                <button
                  key={a.ano}
                  onClick={() => escolher(a)}
                  className={`rounded-md border px-2.5 py-1 text-[12.5px] ${sel?.ano === a.ano && sel.codigo_fipe === a.codigo_fipe ? 'border-brand text-white' : 'border-graphite text-fog hover:text-mist'}`}
                >
                  {anoLabel(a.ano_modelo)} {a.combustivel !== 'Gasolina' ? <span className="text-ash">{a.combustivel}</span> : null}
                </button>
              ))}
              {modelo && !anos.length && <span className="text-[12.5px] text-ash">Carregando…</span>}
            </div>
          </div>
        </div>
      </div>

      {erro && erro !== 'login' && <div className="rounded-lg bg-coral/10 px-3 py-2 text-[13px] text-coral">{erro}</div>}

      {sel && (
        <div className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[12px] text-ash">
                {sel.marca_nome} · {anoLabel(sel.ano_modelo)} · {sel.combustivel} · <span className="mono">{sel.codigo_fipe}</span>
              </div>
              <div className="mt-1 text-[17px] text-white" style={{ fontWeight: 510 }}>
                {sel.modelo_nome}
              </div>
            </div>
            <div className="text-right">
              <div className="display text-[34px]">{brl.format(sel.valor)}</div>
              {variacao != null && (
                <div className={`mono text-[12.5px] ${variacao < 0 ? 'text-coral' : 'text-pulse'}`}>
                  {variacao > 0 ? '+' : ''}
                  {variacao.toFixed(2).replace('.', ',')}% em {hist!.length} meses
                </div>
              )}
            </div>
          </div>
          <div className="mt-4">{hist ? hist.length > 1 ? <Chart serie={hist} /> : <p className="text-[13px] text-ash">Só um mês na base por enquanto.</p> : <p className="text-[13px] text-ash">Carregando histórico…</p>}</div>
          <pre className="mono mt-4 overflow-x-auto rounded-lg border border-graphite bg-void p-3 text-[11.5px] text-fog">
            {`curl "https://fipe.codehall.io/api/v1/precos/${sel.codigo_fipe}/historico?ano_modelo=${sel.ano_modelo === 32000 ? '0km' : sel.ano_modelo}" \\\n  -H "Authorization: Bearer $FIPE_API_KEY"`}
          </pre>
        </div>
      )}
    </div>
  );
}
