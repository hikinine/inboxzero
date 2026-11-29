'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

// ---------- util ----------------------------------------------------------------

function useInView<T extends HTMLElement>(threshold = 0.25): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView];
}

export function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.15);
  return (
    <div ref={ref} className={`ec-reveal ${inView ? 'ec-in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function useCopy(): [boolean, (s: string) => void] {
  const [done, setDone] = useState(false);
  return [
    done,
    (s) => {
      navigator.clipboard?.writeText(s).catch(() => {});
      setDone(true);
      setTimeout(() => setDone(false), 1400);
    },
  ];
}

const nf = new Intl.NumberFormat('pt-BR');
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// ---------- Hero: consulta animada com histórico real ---------------------------

export type HeroVehicle = {
  tipo: string;
  codigo_fipe: string;
  ano: number;
  marca: string;
  modelo: string;
  combustivel: string;
  serie: { mes: string; valor: number }[];
};

function Sparkline({ serie, progress }: { serie: { mes: string; valor: number }[]; progress: number }) {
  const w = 520;
  const h = 150;
  const pad = 8;
  const vals = serie.map((s) => s.valor);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const pts = serie.map((s, i) => [pad + (i * (w - 2 * pad)) / Math.max(1, serie.length - 1), h - pad - ((s.valor - min) / span) * (h - 2 * pad)]);
  const shown = pts.slice(0, Math.max(1, Math.round(progress * pts.length)));
  const d = shown.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const last = shown[shown.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-36 w-full" role="img" aria-label="Histórico de preço">
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={pad} x2={w - pad} y1={h * f} y2={h * f} stroke="var(--color-graphite)" strokeDasharray="3 5" />
      ))}
      <path d={d} fill="none" stroke="var(--color-acid-lime)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      {last && <circle cx={last[0]} cy={last[1]} r="4.5" fill="var(--color-acid-lime)" />}
    </svg>
  );
}

export function HeroConsole({ vehicles }: { vehicles: HeroVehicle[] }) {
  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState(0); // 0..N: digitando; depois: gráfico crescendo
  const v = vehicles[idx];

  useEffect(() => {
    if (!v) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStep(99);
      return;
    }
    setStep(0);
    let s = 0;
    const id = setInterval(() => {
      s += 1;
      setStep(s);
      if (s >= 26) {
        clearInterval(id);
        setIdx((x) => (x + 1) % vehicles.length);
      }
    }, 260);
    return () => clearInterval(id);
  }, [idx, v, vehicles.length]);

  if (!v) return null;
  const typed = Math.min(step, 3);
  const progress = Math.min(1, Math.max(0, (step - 3) / 6));
  const first = v.serie[0]?.valor ?? 0;
  const lastV = v.serie[v.serie.length - 1]?.valor ?? 0;
  const varPct = first ? ((lastV - first) / first) * 100 : 0;

  return (
    <div className="card mx-auto max-w-4xl overflow-hidden text-left" style={{ boxShadow: 'var(--shadow-xl)' }}>
      <div className="flex items-center gap-2 border-b border-graphite px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-smoke" />
        <span className="h-2.5 w-2.5 rounded-full bg-smoke" />
        <span className="h-2.5 w-2.5 rounded-full bg-smoke" />
        <div className="ml-3 flex gap-1">
          {vehicles.map((x, i) => (
            <span key={x.codigo_fipe} className={`mono rounded px-2 py-0.5 text-[11px] ${i === idx ? 'bg-white/10 text-mist' : 'text-ash'}`}>
              {x.tipo}
            </span>
          ))}
        </div>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="mono whitespace-pre border-b border-graphite p-4 text-[12.5px] leading-relaxed lg:border-b-0 lg:border-r">
          <div className="text-ash">$ curl fipe.codehall.io/api/v1/precos/ \</div>
          <div>
            {'    '}
            <span className="text-brand">{v.codigo_fipe}</span>/historico \
          </div>
          {typed >= 2 && (
            <div className="ec-line ec-in">
              {'    '}-d <span className="text-brand">ano_modelo</span>=<span className="text-mist">{v.ano}</span> \
            </div>
          )}
          {typed >= 3 && <div className="ec-line ec-in text-ash">{'    '}-H &quot;Authorization: Bearer fipe_…&quot;</div>}
          {step < 3 && <span className="ec-caret" />}
          {step >= 4 && (
            <div className="mt-3 text-fog">
              <span className="text-pulse">200 OK</span> · {v.serie.length} meses
              <div className="text-ash">X-Credits-Used: 1</div>
            </div>
          )}
        </div>
        <div className="p-5">
          <div className="text-[12px] text-ash">
            {v.marca} · {v.ano} · {v.combustivel}
          </div>
          <div className="mt-0.5 truncate text-[15px] text-white" style={{ fontWeight: 510 }}>
            {v.modelo}
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="display text-[34px]">{step >= 4 ? brl.format(lastV) : '—'}</span>
            {step >= 9 && (
              <span className={`mono text-[13px] ${varPct < 0 ? 'text-coral' : 'text-pulse'}`}>
                {varPct > 0 ? '+' : ''}
                {varPct.toFixed(1).replace('.', ',')}% em {v.serie.length} meses
              </span>
            )}
          </div>
          <div className="mt-2">{step >= 4 ? <Sparkline serie={v.serie} progress={progress} /> : <div className="h-36" />}</div>
          <div className="mono flex justify-between text-[10.5px] text-ash">
            <span>{v.serie[0]?.mes}</span>
            <span>{v.serie[v.serie.length - 1]?.mes}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Números da base ----------------------------------------------------

function CountUp({ to, duration = 1400 }: { to: number; duration?: number }) {
  const [ref, inView] = useInView<HTMLSpanElement>(0.4);
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.max(0, Math.min(1, (t - t0) / duration));
      setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return <span ref={ref}>{nf.format(val)}</span>;
}

export function BaseNumbers({ items, note }: { items: [string, number, string][]; note: string }) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-graphite bg-graphite lg:grid-cols-4">
        {items.map(([label, n, sub]) => (
          <div key={label} className="fx-spot bg-carbon p-7">
            <div className="display fx-num text-[32px] sm:text-[42px]">
              <CountUp to={n} />
            </div>
            <div className="mt-1 text-[13px] text-mist" style={{ fontWeight: 510 }}>
              {label}
            </div>
            <div className="mt-0.5 text-[12px] text-ash">{sub}</div>
          </div>
        ))}
      </div>
      <p className="mono mt-3 text-[11.5px] text-ash">{note}</p>
    </div>
  );
}

// ---------- API showcase -------------------------------------------------------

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
  const [copied, copy] = useCopy();
  return (
    <Reveal delay={120}>
      <div className="card fx-spot fx-tilt overflow-hidden" data-tilt="3" style={{ boxShadow: '0 30px 100px -30px rgb(var(--accent-rgb) / 0.3)' }}>
        <div className="flex items-center justify-between border-b border-graphite px-2">
          <div className="flex">
            {Object.keys(SNIPPETS).map((k) => (
              <button
                key={k}
                onClick={() => setTab(k as keyof typeof SNIPPETS)}
                className={`mono px-3 py-2.5 text-[12px] transition ${tab === k ? 'text-white' : 'text-ash hover:text-fog'}`}
                style={tab === k ? { boxShadow: 'inset 0 -1px 0 var(--color-acid-lime)' } : undefined}
              >
                {k}
              </button>
            ))}
          </div>
          <button onClick={() => copy(SNIPPETS[tab])} className="mr-1 rounded p-1.5 text-ash hover:bg-white/5 hover:text-mist" aria-label="Copiar">
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
        <pre className="mono overflow-x-auto p-4 text-[12.5px] leading-relaxed text-mist">{SNIPPETS[tab]}</pre>
        <div className="border-t border-graphite">
          <div className="mono flex items-center gap-2 px-4 pt-3 text-[11px] text-ash">
            <span className="text-pulse">200</span> resposta (resumida)
          </div>
          <pre className="mono max-h-72 overflow-auto p-4 pt-2 text-[12px] leading-relaxed text-fog">{RESPONSE}</pre>
        </div>
      </div>
    </Reveal>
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
  return (
    <Reveal>
      <div className="card fx-spot fx-tilt overflow-hidden" data-tilt="3" style={{ boxShadow: '0 30px 100px -30px rgb(var(--accent-rgb) / 0.3)' }}>
        <div className="mono flex items-center justify-between border-b border-graphite px-4 py-2.5 text-[11px] uppercase tracking-wider text-ash">
          <span>api_requests</span>
          <span>créditos</span>
        </div>
        <div className="divide-y divide-graphite/70">
          {LOG.map(([t, ep, p, st, cr, key]) => (
            <div key={t + ep} className="flex items-center gap-3 px-4 py-2.5 text-[12.5px]">
              <span className="mono w-16 shrink-0 text-ash">{t}</span>
              <span className={`mono w-9 shrink-0 ${st >= 400 ? 'text-coral' : 'text-pulse'}`}>{st}</span>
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
    </Reveal>
  );
}

// ---------- FAQ ----------------------------------------------------------------

export function Faq({ items }: { items: [string, React.ReactNode][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="fx-spot divide-y divide-graphite rounded-xl border border-graphite bg-carbon/40">
      {items.map(([q, a], i) => (
        <div key={q}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] text-mist hover:bg-white/[0.02]"
            style={{ fontWeight: 510 }}
            aria-expanded={open === i}
          >
            {q}
            <span className="mono text-ash">{open === i ? '−' : '+'}</span>
          </button>
          {open === i && <div className="px-5 pb-5 text-[14px] leading-relaxed text-fog">{a}</div>}
        </div>
      ))}
    </div>
  );
}
