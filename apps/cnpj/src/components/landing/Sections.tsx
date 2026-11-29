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

// ---------- Hero: console que monta uma lista de leads --------------------------

type Lead = { nome: string; cnpj: string; local: string; cnae: string; tel: string; email: string; abertura: string };

const DEMOS: { label: string; filtros: [string, string][]; total: number; leads: Lead[] }[] = [
  {
    label: 'Restaurantes abertos em 2025 em Salvador, com telefone',
    filtros: [
      ['uf', 'BA'],
      ['municipio', '3849'],
      ['divisao', '56'],
      ['abertura_de', '2025-01-01'],
      ['com_telefone', 'true'],
    ],
    total: 9773,
    leads: [
      { nome: 'SABOR DA BAHIA REFEICOES LTDA', cnpj: '58.4••.•••/0001-12', local: 'Salvador/BA', cnae: '5611201', tel: '+55 71 9••••-••21', email: 'contato@sabor…', abertura: 'mar/2025' },
      { nome: 'ACARAJE DA PRAIA', cnpj: '59.1••.•••/0001-40', local: 'Salvador/BA', cnae: '5611203', tel: '+55 71 9••••-••08', email: '—', abertura: 'jun/2025' },
      { nome: 'BISTRO RIO VERMELHO LTDA', cnpj: '60.0••.•••/0001-77', local: 'Salvador/BA', cnae: '5611201', tel: '+55 71 3•••-••90', email: 'reservas@bis…', abertura: 'ago/2025' },
      { nome: 'PIZZARIA BARRA SUL', cnpj: '60.7••.•••/0001-03', local: 'Salvador/BA', cnae: '5611201', tel: '+55 71 9••••-••55', email: 'pedidos@piz…', abertura: 'out/2025' },
    ],
  },
  {
    label: 'Software houses LTDA em SP com capital acima de R$ 100 mil',
    filtros: [
      ['uf', 'SP'],
      ['cnae', '6201501'],
      ['natureza_juridica', '2062'],
      ['capital_min', '100000'],
      ['com_email', 'true'],
    ],
    total: 2117,
    leads: [
      { nome: 'NUVEM CODE SISTEMAS LTDA', cnpj: '41.2••.•••/0001-61', local: 'São Paulo/SP', cnae: '6201501', tel: '+55 11 9••••-••14', email: 'oi@nuvemco…', abertura: 'fev/2021' },
      { nome: 'ALFA DIGITAL TECNOLOGIA LTDA', cnpj: '33.8••.•••/0001-09', local: 'Campinas/SP', cnae: '6201501', tel: '+55 19 3•••-••70', email: 'comercial@alf…', abertura: 'set/2019' },
      { nome: 'BITWISE SOLUCOES LTDA', cnpj: '47.5••.•••/0001-33', local: 'Barueri/SP', cnae: '6201501', tel: '+55 11 4•••-••02', email: 'contato@bitw…', abertura: 'jan/2023' },
      { nome: 'PONTO ZERO SOFTWARE LTDA', cnpj: '28.6••.•••/0001-85', local: 'São Paulo/SP', cnae: '6201501', tel: '+55 11 9••••-••47', email: 'vendas@pont…', abertura: 'jul/2017' },
    ],
  },
  {
    label: 'Clínicas odontológicas no Simples em MG',
    filtros: [
      ['uf', 'MG'],
      ['q', 'odonto'],
      ['cnae', '8630504'],
      ['simples', 'true'],
      ['porte', 'MICRO_EMPRESA'],
    ],
    total: 9752,
    leads: [
      { nome: 'SORRISO PLENO ODONTOLOGIA LTDA', cnpj: '37.9••.•••/0001-56', local: 'Belo Horizonte/MG', cnae: '8630504', tel: '+55 31 3•••-••18', email: 'agenda@sorr…', abertura: 'mai/2020' },
      { nome: 'ODONTO SAVASSI', cnpj: '45.0••.•••/0001-29', local: 'Belo Horizonte/MG', cnae: '8630504', tel: '+55 31 9••••-••63', email: '—', abertura: 'nov/2022' },
      { nome: 'CLINICA ODONTO VIDA LTDA', cnpj: '22.4••.•••/0001-90', local: 'Contagem/MG', cnae: '8630504', tel: '+55 31 3•••-••44', email: 'contato@odon…', abertura: 'abr/2015' },
      { nome: 'ODONTOLOGIA PAMPULHA', cnpj: '51.3••.•••/0001-17', local: 'Belo Horizonte/MG', cnae: '8630504', tel: '+55 31 9••••-••80', email: 'ola@odontop…', abertura: 'fev/2024' },
    ],
  },
];

export function HeroConsole() {
  const [demo, setDemo] = useState(0);
  const [step, setStep] = useState(0); // 0..filtros.length = filtros digitados; +1 = resultados
  const d = DEMOS[demo];

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setStep(d.filtros.length + 1 + d.leads.length);
      return;
    }
    setStep(0);
    let s = 0;
    const total = d.filtros.length + 1 + d.leads.length;
    const id = setInterval(() => {
      s += 1;
      setStep(s);
      if (s >= total + 8) {
        clearInterval(id);
        setDemo((x) => (x + 1) % DEMOS.length);
      }
    }, 380);
    return () => clearInterval(id);
  }, [demo, d.filtros.length, d.leads.length]);

  const shownFilters = d.filtros.slice(0, Math.min(step, d.filtros.length));
  const ran = step > d.filtros.length;
  const shownLeads = ran ? d.leads.slice(0, step - d.filtros.length - 1) : [];

  return (
    <div className="card mx-auto max-w-4xl overflow-hidden text-left" style={{ boxShadow: 'var(--shadow-xl)' }}>
      <div className="flex items-center gap-2 border-b border-graphite px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-smoke" />
        <span className="h-2.5 w-2.5 rounded-full bg-smoke" />
        <span className="h-2.5 w-2.5 rounded-full bg-smoke" />
        <span className="mono ml-2 truncate text-[11.5px] text-ash">{d.label}</span>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="mono whitespace-pre border-b border-graphite p-4 text-[12.5px] leading-relaxed lg:border-b-0 lg:border-r">
          <div className="text-ash">$ curl -G cnpj.codehall.io/api/v1/prospeccao \</div>
          <div className="text-ash">{'    '}-H &quot;Authorization: Bearer cnpj_…&quot; \</div>
          {shownFilters.map(([k, v], i) => (
            <div key={k} className="ec-line ec-in">
              {'    '}-d <span className="text-brand">{k}</span>=<span className="text-mist">{v}</span>
              {i < d.filtros.length - 1 || !ran ? ' \\' : ''}
            </div>
          ))}
          {!ran && <span className="ec-caret" />}
          {ran && (
            <div className="mt-3 text-fog">
              <span className="text-pulse">200 OK</span> · total <span className="text-mist">{nf.format(d.total)}</span> leads
              <div className="text-ash">X-Credits-Used: {shownLeads.length}</div>
            </div>
          )}
        </div>
        <div className="min-h-[248px] p-2">
          {!ran ? (
            <div className="flex h-full min-h-[232px] items-center justify-center text-[13px] text-ash">montando o filtro…</div>
          ) : (
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-ash">
                  <th className="px-2 py-1.5 font-normal">empresa</th>
                  <th className="hidden px-2 py-1.5 font-normal sm:table-cell">contato</th>
                  <th className="px-2 py-1.5 text-right font-normal">abertura</th>
                </tr>
              </thead>
              <tbody>
                {shownLeads.map((l) => (
                  <tr key={l.cnpj} className="ec-line ec-in border-t border-graphite/70 align-top">
                    <td className="px-2 py-2">
                      <div className="text-mist" style={{ fontWeight: 510 }}>
                        {l.nome}
                      </div>
                      <div className="mono text-[11px] text-ash">
                        {l.cnpj} · {l.local} · {l.cnae}
                      </div>
                    </td>
                    <td className="mono hidden px-2 py-2 text-[11.5px] text-fog sm:table-cell">
                      <div>{l.tel}</div>
                      <div className="text-ash">{l.email}</div>
                    </td>
                    <td className="px-2 py-2 text-right text-fog">{l.abertura}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Números da base ----------------------------------------------------

function CountUp({ to, duration = 1400 }: { to: number; duration?: number }) {
  const [ref, inView] = useInView<HTMLSpanElement>(0.4);
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.max(0, Math.min(1, (t - t0) / duration));
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return <span ref={ref}>{nf.format(v)}</span>;
}

export function BaseNumbers({ totais, release }: { totais: Record<string, number> | null; release: string | null }) {
  const items: [string, number | null, string][] = [
    ['estabelecimentos', totais?.estabelecimentos ?? 74373417, 'matrizes e filiais, de 1900 a hoje'],
    ['ativos', totais?.ativos ?? 28654378, 'empresas em funcionamento'],
    ['vínculos de sócios', totais?.socios ?? 28671796, 'pessoas e empresas no quadro societário'],
    ['optantes do Simples', totais?.simples ?? 26333397, 'incluindo MEI'],
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-graphite bg-graphite lg:grid-cols-4">
        {items.map(([label, n, sub]) => (
          <div key={label} className="fx-spot bg-carbon p-7">
            <div className="display fx-num text-[32px] sm:text-[42px]">{n != null ? <CountUp to={n} /> : '—'}</div>
            <div className="mt-1 text-[13px] text-mist" style={{ fontWeight: 510 }}>
              {label}
            </div>
            <div className="mt-0.5 text-[12px] text-ash">{sub}</div>
          </div>
        ))}
      </div>
      <p className="mono mt-3 text-[11.5px] text-ash">
        fonte: dados abertos do CNPJ, Receita Federal{release ? ` · ${release.replace('Dados abertos CNPJ ', 'base de ')}` : ''} · atualizado todo mês
      </p>
    </div>
  );
}

// ---------- API showcase (abas curl / JS / Python) -----------------------------

const SNIPPETS: Record<string, string> = {
  curl: `curl https://cnpj.codehall.io/api/v1/empresas/47960950000121 \\
  -H "Authorization: Bearer $CNPJ_API_KEY"`,
  javascript: `const res = await fetch(
  "https://cnpj.codehall.io/api/v1/empresas/lote",
  {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.CNPJ_API_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ cnpjs: crm.map((c) => c.cnpj) }),
  },
);
const { resultados } = await res.json();`,
  python: `import os, requests

r = requests.get(
    "https://cnpj.codehall.io/api/v1/prospeccao",
    headers={"Authorization": f"Bearer {os.environ['CNPJ_API_KEY']}"},
    params={"uf": "PE", "divisao": "86", "com_email": "true", "por_pagina": 100},
)
leads = r.json()["resultados"]`,
};

const RESPONSE = `{
  "cnpj_formatado": "47.960.950/0001-21",
  "razao_social": "MAGAZINE LUIZA S/A",
  "situacao": { "codigo": "ATIVA", "data": "2005-11-03" },
  "porte": "DEMAIS",
  "capital_social": 14202162484,
  "atividade_principal": {
    "codigo": "4713004",
    "divisao": { "codigo": "47", "descricao": "COMÉRCIO VAREJISTA" }
  },
  "contato": {
    "telefones": ["+551637112002"],
    "email": "fiscal.estadual@magazineluiza.com.br"
  },
  "socios": [
    { "nome": "FREDERICO TRAJANO INACIO RODRIGUES",
      "qualificacao": "Presidente", "faixa_etaria": "41-50",
      "empresas_do_socio": 7 }
  ],
  "estabelecimentos_total": 1918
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
  ['14:02:11', 'GET /v1/prospeccao', 'uf=BA cnae=5611201 por_pagina=50', 200, 50, 'Produção'],
  ['14:02:09', 'GET /v1/prospeccao/contagem', 'uf=BA cnae=5611201', 200, 0, 'Produção'],
  ['13:57:40', 'POST /v1/empresas/lote', '100 cnpjs', 200, 96, 'Sync CRM'],
  ['13:51:02', 'GET /v1/empresas/{cnpj}', 'cnpj=47960950000121', 200, 1, 'Sync CRM'],
  ['13:50:58', 'GET /v1/empresas/{cnpj}', 'cnpj=11111111111111', 400, 0, 'Sync CRM'],
  ['13:44:17', 'EXPLORER /x/export.csv', 'uf=SE divisao=86', 200, 312, 'explorador'],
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
