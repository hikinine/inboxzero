'use client';

import { useState } from 'react';
import { Boxes, Check, Copy, Gauge, History, Layers, Plus, ScrollText, Search } from 'lucide-react';
import { useInView, useSteps } from './Fx';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

// ---------- Moldura de janela dos mocks ----------------------------------------

function WindowBar({ url }: { url: string }) {
  return (
    <div className="flex h-10 items-center gap-3 border-b border-white/[0.06] px-3.5">
      <span className="lp-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="mono mx-auto truncate rounded-md bg-white/[0.04] px-3 py-1 text-[11px] text-ash">{url}</span>
      <span className="w-[39px] shrink-0" />
    </div>
  );
}

// ---------- Hero: histórico de preço de um veículo ------------------------------

export type HeroVehicle = {
  tipo: string;
  codigo_fipe: string;
  ano: number;
  marca: string;
  modelo: string;
  combustivel: string;
  serie: { mes: string; valor: number }[];
  /** true quando a base não respondeu e o mock usa uma série ilustrativa */
  exemplo?: boolean;
};

/** Série ilustrativa, usada só se a base estiver fora do ar na hora do render. */
const SAMPLE_VEHICLE: HeroVehicle = {
  tipo: 'carros',
  codigo_fipe: '004517-9',
  ano: 2022,
  marca: 'GM - Chevrolet',
  modelo: 'ONIX HATCH LT 1.0 12V Flex 5p Mec.',
  combustivel: 'Flex',
  exemplo: true,
  serie: [64310, 64120, 63890, 63540, 63410, 62980, 62750, 62390, 61940, 61700, 61350, 61082].map((valor, i) => ({
    mes: ['dez/2025', 'jan/2026', 'fev/2026', 'mar/2026', 'abr/2026', 'mai/2026', 'jun/2026', 'jul/2026', 'ago/2026', 'set/2026', 'out/2026', 'nov/2026'][i],
    valor,
  })),
};

const TIPO: Record<string, string> = { carros: 'Carro', motos: 'Moto', caminhoes: 'Caminhão' };

const SIDEBAR = [
  [Gauge, 'Consulta'],
  [History, 'Histórico'],
  [Search, 'Busca'],
  [Boxes, 'Lote'],
  [Layers, 'Catálogo'],
  [ScrollText, 'Auditoria'],
] as const;

const pct = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1).replace('.', ',')}%`;

function PriceChart({ serie }: { serie: { mes: string; valor: number }[] }) {
  const vals = serie.map((s) => s.valor);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  // viewBox 100x100 esticado; o traço não escala (vector-effect) e o ponto final é HTML.
  const pts = serie.map((s, i) => [(i * 100) / Math.max(1, serie.length - 1), 90 - ((s.valor - min) / span) * 78] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  const last = pts[pts.length - 1];
  return (
    <div className="relative h-36 sm:h-44">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" role="img" aria-label="Histórico de preço">
        <defs>
          <linearGradient id="lp-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(var(--accent-rgb))" stopOpacity="0.16" />
            <stop offset="1" stopColor="rgb(var(--accent-rgb))" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[12, 51, 90].map((y) => (
          <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={`${line} L100,100 L0,100 Z`} fill="url(#lp-area)" className="lp-fade-in" style={{ '--d': '700ms' } as React.CSSProperties} />
        <path
          d={line}
          pathLength={1}
          fill="none"
          stroke="rgb(var(--accent-rgb))"
          strokeWidth="1.75"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="lp-draw"
        />
      </svg>
      {last && <span className="lp-chart-dot lp-fade-in" style={{ left: `${last[0]}%`, top: `${last[1]}%`, '--d': '1400ms' } as React.CSSProperties} />}
    </div>
  );
}

export function HeroMock({ vehicles: fetched }: { vehicles: HeroVehicle[] }) {
  const vehicles = fetched.length > 0 ? fetched : [SAMPLE_VEHICLE];
  const [idx, setIdx] = useState(0);
  const v = vehicles[idx] ?? vehicles[0];
  const months = v.serie
    .map((s, i) => ({ ...s, delta: i > 0 && v.serie[i - 1].valor ? ((s.valor - v.serie[i - 1].valor) / v.serie[i - 1].valor) * 100 : null }))
    .slice(-6)
    .reverse();
  // passos: 3 trechos da URL digitados, 1 para a resposta, 1 por linha da tabela
  const TYPED = 3;
  const step = useSteps(TYPED + 1 + months.length, 320, {
    key: idx,
    hold: 16,
    onDone: () => setIdx((x) => (x + 1) % vehicles.length),
  });
  const ran = step > TYPED;
  const rows = ran ? step - TYPED - 1 : 0;

  const first = v.serie[0]?.valor ?? 0;
  const lastV = v.serie[v.serie.length - 1]?.valor ?? 0;
  const varPct = first ? ((lastV - first) / first) * 100 : 0;

  return (
    <div className="lp-window text-left">
      <WindowBar url="fipe.codehall.io/dashboard/consulta" />
      <div className="grid md:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="hidden flex-col border-r border-white/[0.06] p-3 md:flex">
          <div className="space-y-0.5">
            {SIDEBAR.map(([Icon, label], i) => (
              <div key={label} className="lp-side-item" data-on={i === 1}>
                <Icon size={15} strokeWidth={1.5} />
                {label}
              </div>
            ))}
          </div>
          <div className="mt-auto rounded-lg border border-white/[0.06] p-3">
            <div className="text-[11px] text-ash">Saldo</div>
            <div className="mono mt-0.5 text-[13px] text-mist">4.812 créditos</div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full w-[62%] rounded-full bg-white/30" />
            </div>
          </div>
        </aside>

        <div className="min-w-0 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="hidden items-center gap-2 text-[14px] text-white sm:flex" style={{ fontWeight: 510 }}>
              Histórico
              {v.exemplo && <span className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[10.5px] font-normal text-ash">dados de exemplo</span>}
            </div>
            <div className="-mx-1 flex gap-0.5 overflow-x-auto px-1" role="tablist" aria-label="Veículos de exemplo">
              {vehicles.map((x, i) => (
                <button key={x.codigo_fipe} type="button" role="tab" aria-selected={i === idx} onClick={() => setIdx(i)} className="lp-tab">
                  {TIPO[x.tipo] ?? x.tipo}
                </button>
              ))}
            </div>
          </div>

          <div className="mono lp-req mt-4 min-h-[64px] sm:min-h-[42px]">
            <span className="lp-method">GET</span>
            /v1/precos/
            {step >= 1 && (
              <span key={`${idx}-a`} className="lp-tok">
                <b>{v.codigo_fipe}</b>
              </span>
            )}
            {step >= 2 && (
              <span key={`${idx}-b`} className="lp-tok">
                /historico
              </span>
            )}
            {step >= 3 && (
              <span key={`${idx}-c`} className="lp-tok">
                <span className="text-ash">?</span>
                <b>ano_modelo</b>={v.ano}
              </span>
            )}
            {!ran && <span className="lp-caret" aria-hidden="true" />}
          </div>

          <div className="mono mt-3 flex h-5 items-center gap-x-4 overflow-hidden whitespace-nowrap text-[11.5px] text-ash">
            {ran ? (
              <>
                <span className="flex items-center gap-1.5 text-mist">
                  <span className="lp-status-dot" />
                  200 OK
                </span>
                <span>
                  <span className="text-mist">{v.serie.length}</span> meses
                </span>
                <span className="hidden sm:inline">X-Credits-Used: 1</span>
              </>
            ) : (
              <span>consultando…</span>
            )}
          </div>

          <div className="mt-4 grid gap-x-8 gap-y-6 border-t border-white/[0.06] pt-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className="text-[12px] text-ash">
                {v.marca} · {v.ano} · {v.combustivel}
              </div>
              <div className="mt-0.5 truncate text-[14px] text-mist" style={{ fontWeight: 510 }}>
                {v.modelo}
              </div>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[30px] tabular-nums tracking-[-0.03em] text-white sm:text-[34px]" style={{ fontWeight: 510 }}>
                  {ran ? brl.format(lastV) : 'R$ —'}
                </span>
                {ran && (
                  <span key={idx} className={`mono lp-fade-in text-[12px] ${varPct < 0 ? 'text-coral' : 'text-pulse'}`}>
                    {pct(varPct)} em {v.serie.length} meses
                  </span>
                )}
              </div>
              <div className="mt-3">{ran ? <PriceChart key={idx} serie={v.serie} /> : <div className="h-36 sm:h-44" />}</div>
              <div className="mono mt-2 flex justify-between text-[10.5px] text-ash">
                <span>{v.serie[0]?.mes}</span>
                <span>{v.serie[v.serie.length - 1]?.mes}</span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="grid grid-cols-[minmax(0,1fr)_auto_52px] gap-x-3 pb-2 text-[11px] text-ash">
                <span>Mês</span>
                <span className="text-right">Valor</span>
                <span className="text-right">Var.</span>
              </div>
              {months.map((m, i) => (
                <div
                  key={`${idx}-${m.mes}`}
                  data-on={i < rows}
                  className="lp-row mono grid grid-cols-[minmax(0,1fr)_auto_52px] gap-x-3 border-t border-white/[0.05] py-2 text-[12px]"
                >
                  <span className="truncate text-fog">{m.mes}</span>
                  <span className="text-right tabular-nums text-mist">{brl.format(m.valor)}</span>
                  <span className={`text-right tabular-nums ${m.delta == null || Math.abs(m.delta) < 0.05 ? 'text-ash' : m.delta < 0 ? 'text-coral' : 'text-pulse'}`}>
                    {m.delta == null ? '—' : pct(m.delta)}
                  </span>
                </div>
              ))}
              {[70, 52].map((w) => (
                <div key={w} className="flex items-center justify-between border-t border-white/[0.05] py-3.5" aria-hidden="true">
                  <div className="lp-skel" style={{ width: `${w}%` }} />
                  <div className="lp-skel w-8" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- API: abas de código + resposta -------------------------------------

const SNIPPETS: Record<string, string> = {
  curl: `curl "https://fipe.codehall.io/api/v1/precos/004517-9?ano_modelo=2022" \\
  -H "Authorization: Bearer $FIPE_API_KEY"`,
  javascript: `const res = await fetch("https://fipe.codehall.io/api/v1/precos/lote", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.FIPE_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    itens: frota.map((v) => ({ codigo_fipe: v.fipe, ano_modelo: v.ano })),
  }),
});
const { resultados } = await res.json();`,
  python: `import os, requests

r = requests.get(
    "https://fipe.codehall.io/api/v1/busca",
    headers={"Authorization": f"Bearer {os.environ['FIPE_API_KEY']}"},
    params={"q": "onix", "ano_min": 2020, "valor_max": 70000, "ordem": "valor_asc"},
)
for v in r.json()["resultados"]:
    print(v["modelo"]["nome"], v["ano_modelo"], v["valor_formatado"])`,
};

const RESPONSE = `{
  "codigo_fipe": "004517-9",
  "referencia": { "codigo": 339, "mes": "novembro/2026" },
  "itens": [{
    "tipo": "carros",
    "marca": { "codigo": 23, "nome": "GM - Chevrolet" },
    "modelo": { "nome": "ONIX HATCH LT 1.0 12V Flex 5p Mec." },
    "ano_modelo": 2022,
    "combustivel": "Flex",
    "valor": 61082,
    "valor_formatado": "R$ 61.082,00",
    "autenticacao": "…"
  }]
}`;

export function ApiShowcase() {
  const [tab, setTab] = useState<keyof typeof SNIPPETS>('curl');
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(SNIPPETS[tab]).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className="lp-panel min-w-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-2.5 py-2">
        <div className="flex gap-0.5" role="tablist" aria-label="Linguagem">
          {Object.keys(SNIPPETS).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="mono lp-tab">
              {k}
            </button>
          ))}
        </div>
        <button type="button" onClick={copy} className="rounded-md p-1.5 text-ash transition-colors hover:bg-white/5 hover:text-mist" aria-label="Copiar código">
          {copied ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}
        </button>
      </div>
      <pre className="mono lp-code min-h-[150px] overflow-x-auto p-4">{SNIPPETS[tab]}</pre>
      <div className="border-t border-white/[0.06]">
        <div className="mono flex items-center gap-2 px-4 pt-3 text-[11px] text-ash">
          <span className="lp-status-dot" />
          <span className="text-mist">200</span> resposta (resumida)
        </div>
        <pre className="mono lp-code max-h-72 overflow-auto p-4 pt-2 text-[12px] text-fog">{RESPONSE}</pre>
      </div>
    </div>
  );
}

// ---------- Auditoria (mock da trilha) ------------------------------------------

const LOG: [string, string, string, number, number, string][] = [
  ['14:02:11', 'POST /v1/precos/lote', '100 itens', 200, 97, 'Frota'],
  ['14:01:40', 'GET /v1/precos/{codigo_fipe}/historico', '004517-9 · 2022', 200, 1, 'App seguros'],
  ['13:58:02', 'GET /v1/busca', 'q=onix valor_max=70000', 200, 1, 'App seguros'],
  ['13:57:44', 'GET /v1/marcas', 'tipo=motos', 200, 0, 'App seguros'],
  ['13:51:09', 'GET /v1/precos/{codigo_fipe}', '999999-9 · 2010', 404, 0, 'Frota'],
  ['13:44:17', 'CONSULTA /x/historico', '811147-2 · 2023', 200, 0, 'painel'],
];

export function AuditLog() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  return (
    <div ref={ref} className="lp-panel min-w-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5 text-[12px] text-ash">
        <span className="mono">api_requests</span>
        <span>créditos</span>
      </div>
      <div>
        {LOG.map(([t, ep, p, st, cr, key], i) => (
          <div
            key={t + ep}
            data-on={inView}
            style={{ '--d': `${i * 90}ms` } as React.CSSProperties}
            className="lp-row flex items-center gap-3 border-t border-white/[0.05] px-4 py-2.5 text-[12.5px] first:border-t-0"
          >
            <span className="mono hidden w-16 shrink-0 text-ash sm:block">{t}</span>
            <span className={`mono w-8 shrink-0 ${st >= 400 ? 'text-coral' : 'text-fog'}`}>{st}</span>
            <div className="min-w-0 flex-1">
              <div className="mono truncate text-mist">{ep}</div>
              <div className="mono truncate text-[11px] text-ash">
                {p} · {key}
              </div>
            </div>
            <span className="mono shrink-0 text-fog">{cr ? `−${cr}` : '0'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- FAQ ----------------------------------------------------------------

export function Faq({ items }: { items: [string, React.ReactNode][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="border-t border-white/[0.08]">
      {items.map(([q, a], i) => (
        <div key={q} className="lp-faq-item" data-open={open === i}>
          <button
            type="button"
            onClick={() => setOpen(open === i ? null : i)}
            className="lp-faq-q flex w-full items-center justify-between gap-6 py-5 text-left text-[15px] text-mist"
            style={{ fontWeight: 510 }}
            aria-expanded={open === i}
          >
            {q}
            <Plus size={16} strokeWidth={1.5} className="lp-faq-icon" />
          </button>
          <div className="lp-faq-a">
            <div>
              <p className="max-w-2xl pb-6 text-[14.5px] leading-relaxed text-fog">{a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
