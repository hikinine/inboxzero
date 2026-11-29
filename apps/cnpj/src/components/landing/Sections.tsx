'use client';

import { useState } from 'react';
import { Building2, Check, Copy, Filter, KeyRound, Plus, ScrollText, ShieldCheck, Users } from 'lucide-react';
import { useInView, useSteps } from './Fx';

const nf = new Intl.NumberFormat('pt-BR');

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

// ---------- Hero: prospecção montando uma lista de leads -----------------------

type Lead = { nome: string; cnpj: string; local: string; cnae: string; tel: string; email: string; abertura: string };

const DEMOS: { tab: string; label: string; filtros: [string, string][]; total: number; leads: Lead[] }[] = [
  {
    tab: 'Restaurantes',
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
    tab: 'Software',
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
    tab: 'Odontologia',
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

const SIDEBAR = [
  [Filter, 'Prospecção'],
  [Building2, 'Empresas'],
  [Users, 'Sócios'],
  [ShieldCheck, 'Compliance'],
  [ScrollText, 'Auditoria'],
  [KeyRound, 'Chaves'],
] as const;

export function HeroMock() {
  const [demo, setDemo] = useState(0);
  const d = DEMOS[demo];
  const nFiltros = d.filtros.length;
  // passos: 1 por filtro digitado, 1 para a resposta, 1 por linha da tabela
  const step = useSteps(nFiltros + 1 + d.leads.length, 340, {
    key: demo,
    hold: 14,
    onDone: () => setDemo((x) => (x + 1) % DEMOS.length),
  });
  const ran = step > nFiltros;
  const rows = ran ? step - nFiltros - 1 : 0;

  return (
    <div className="lp-window text-left">
      <WindowBar url="cnpj.codehall.io/explorer" />
      <div className="grid md:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="hidden flex-col border-r border-white/[0.06] p-3 md:flex">
          <div className="space-y-0.5">
            {SIDEBAR.map(([Icon, label], i) => (
              <div key={label} className="lp-side-item" data-on={i === 0}>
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
            <div className="hidden text-[14px] text-white sm:block" style={{ fontWeight: 510 }}>
              Prospecção
            </div>
            <div className="-mx-1 flex gap-0.5 overflow-x-auto px-1" role="tablist" aria-label="Exemplos de busca">
              {DEMOS.map((x, i) => (
                <button key={x.tab} type="button" role="tab" aria-selected={i === demo} onClick={() => setDemo(i)} className="lp-tab">
                  {x.tab}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[13px] text-fog">{d.label}</p>
          <div className="mono lp-req mt-2 min-h-[88px] sm:min-h-[64px]">
            <span className="lp-method">GET</span>
            /v1/prospeccao
            {d.filtros.slice(0, Math.min(step, nFiltros)).map(([k, v], i) => (
              <span key={`${demo}-${k}`} className="lp-tok">
                <span className="text-ash">{i ? '&' : '?'}</span>
                <b>{k}</b>={v}
              </span>
            ))}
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
                  total <span className="text-mist">{nf.format(d.total)}</span>
                </span>
                <span className="hidden sm:inline">X-Credits-Used: {rows}</span>
              </>
            ) : (
              <span>montando o filtro…</span>
            )}
          </div>

          <div className="mt-3 border-t border-white/[0.06]">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-2 text-[11px] text-ash sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_72px]">
              <span>Empresa</span>
              <span className="hidden sm:block">Contato</span>
              <span className="text-right">Abertura</span>
            </div>
            {d.leads.map((l, i) => (
              <div
                key={`${demo}-${l.cnpj}`}
                data-on={i < rows}
                className="lp-row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-t border-white/[0.05] py-2.5 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_72px]"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13px] text-mist" style={{ fontWeight: 510 }}>
                    {l.nome}
                  </div>
                  <div className="mono truncate text-[11px] text-ash">
                    {l.cnpj} · {l.local} · {l.cnae}
                  </div>
                </div>
                <div className="mono hidden min-w-0 text-[11.5px] sm:block">
                  <div className="truncate text-fog">{l.tel}</div>
                  <div className="truncate text-ash">{l.email}</div>
                </div>
                <div className="text-right text-[12px] text-fog">{l.abertura}</div>
              </div>
            ))}
            {[62, 48, 55].map((w) => (
              <div key={w} className="flex items-center justify-between border-t border-white/[0.05] py-4" aria-hidden="true">
                <div className="lp-skel" style={{ width: `${w}%` }} />
                <div className="lp-skel w-10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- API: abas de código + resposta -------------------------------------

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
  ['14:02:11', 'GET /v1/prospeccao', 'uf=BA cnae=5611201 por_pagina=50', 200, 50, 'Produção'],
  ['14:02:09', 'GET /v1/prospeccao/contagem', 'uf=BA cnae=5611201', 200, 0, 'Produção'],
  ['13:57:40', 'POST /v1/empresas/lote', '100 cnpjs', 200, 96, 'Sync CRM'],
  ['13:51:02', 'GET /v1/empresas/{cnpj}', 'cnpj=47960950000121', 200, 1, 'Sync CRM'],
  ['13:50:58', 'GET /v1/empresas/{cnpj}', 'cnpj=11111111111111', 400, 0, 'Sync CRM'],
  ['13:44:17', 'EXPLORER /x/export.csv', 'uf=SE divisao=86', 200, 312, 'explorador'],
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
