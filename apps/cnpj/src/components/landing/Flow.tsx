'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Linkedin, Mail, MessageCircle, Phone, Video } from 'lucide-react';

/*
 * "Da busca à receita": uma cena só, função pura de `p` (0 a 6, uma unidade por etapa).
 * Os mesmos elementos atravessam as seis etapas: as linhas da busca viram nós, os nós se
 * ligam aos canais, a conversa vira o convite, o convite vira um card do pipeline e o card
 * chega em "Ganho". Quem dirige `p` muda conforme o contexto:
 *   - scroll: desktop, seção alta com a cena sticky;
 *   - auto:   telas pequenas, loop por tempo enquanto a cena está visível;
 *   - static: prefers-reduced-motion, as seis etapas paradas em sequência.
 */

const NAV = 56;
const WRAP = 'mx-auto w-full max-w-page px-5 sm:px-8';
const TALL = '(min-width: 1024px) and (min-height: 640px)';
const nf = new Intl.NumberFormat('pt-BR');

const STEPS = [
  {
    tag: 'Busca',
    title: 'Tudo começa num filtro',
    text: 'Descreva o cliente ideal em parâmetros: região, atividade, capital, contato. A lista chega em milissegundos, e a contagem não gasta crédito.',
  },
  {
    tag: 'Nichos',
    title: 'Os nichos aparecem',
    text: 'Compare segmentos lado a lado e fique com as empresas que têm o perfil certo, já com telefone e e-mail.',
  },
  {
    tag: 'Canais',
    title: 'Cada empresa, um canal',
    text: 'Os contatos saem prontos para o WhatsApp, a caixa de entrada, a ligação e o LinkedIn. As mensagens vão, as respostas voltam.',
  },
  {
    tag: 'Reunião',
    title: 'A conversa vira reunião',
    text: 'Quem responde ganha um horário na agenda. Você chega sabendo sócios, porte, regime e tempo de casa.',
  },
  {
    tag: 'Pipeline',
    title: 'A reunião entra no pipeline',
    text: 'Lead, contato, reunião, proposta. Os cards andam de coluna enquanto a próxima lista já está sendo montada.',
  },
  {
    tag: 'Conversão',
    title: 'E o pipeline vira receita',
    text: 'Contrato ganho, valor no caixa. O caminho inteiro começou em uma chamada à API.',
  },
];

const TOKENS: [string, string][] = [
  ['uf', 'SP'],
  ['cnae', '6201501'],
  ['capital_min', '100000'],
  ['com_email', 'true'],
];

const NICHES: [string, number][] = [
  ['Restaurantes', 9773],
  ['Software', 2117],
  ['Odontologia', 9752],
];

const COMPANIES = [
  { nome: 'NUVEM CODE SISTEMAS LTDA', cnpj: '41.2••.•••/0001-61', local: 'São Paulo/SP', tel: '+55 11 9••••-••14', email: 'oi@nuvemco…', abertura: 'fev/2021' },
  { nome: 'ALFA DIGITAL TECNOLOGIA LTDA', cnpj: '33.8••.•••/0001-09', local: 'Campinas/SP', tel: '+55 19 3•••-••70', email: 'comercial@alf…', abertura: 'set/2019' },
  { nome: 'BITWISE SOLUCOES LTDA', cnpj: '47.5••.•••/0001-33', local: 'Barueri/SP', tel: '+55 11 4•••-••02', email: 'contato@bitw…', abertura: 'jan/2023' },
  { nome: 'PONTO ZERO SOFTWARE LTDA', cnpj: '28.6••.•••/0001-85', local: 'São Paulo/SP', tel: '+55 11 9••••-••47', email: 'vendas@pont…', abertura: 'jul/2017' },
];

// Cores de canal bem baixas: só tingem o ícone.
const CHANNELS = [
  { label: 'WhatsApp', Icon: MessageCircle, color: '#74c69d' },
  { label: 'E-mail', Icon: Mail, color: '#7ea6ff' },
  { label: 'Telefone', Icon: Phone, color: '#d1b384' },
  { label: 'LinkedIn', Icon: Linkedin, color: '#9db3d4' },
];

// empresa -> canal; `a`/`b` afastam as pontas quando duas linhas dividem o mesmo nó
const LINKS = [
  { c: 0, ch: 0, a: 0, b: -5 },
  { c: 1, ch: 0, a: -6, b: 5 },
  { c: 1, ch: 1, a: 6, b: -5 },
  { c: 2, ch: 1, a: -6, b: 5 },
  { c: 2, ch: 2, a: 6, b: 0 },
  { c: 3, ch: 3, a: 0, b: 0 },
];

const BUBBLES: [boolean, string][] = [
  [true, 'Oi! Vi que a Nuvem Code abriu filial em Campinas. Faz sentido conversar 15 min?'],
  [false, 'Faz sim. Quinta às 14h?'],
  [true, 'Fechado, mando o convite.'],
];

const STAGES = ['Lead', 'Contato', 'Reunião', 'Proposta', 'Ganho'];

const FUNNEL: [string, number, number][] = [
  ['Empresas na lista', 2117, 1],
  ['Conversas', 318, 0.42],
  ['Reuniões', 41, 0.18],
  ['Contratos', 9, 0.07],
];
const CONTRACT = 48000;

// ---------- Matemática -----------------------------------------------------------

type R = { x: number; y: number; w: number; h: number; o: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rect = (x: number, y: number, w: number, h: number, o = 1): R => ({ x, y, w, h, o });
const mixR = (a: R, b: R, t: number): R =>
  t <= 0 ? a : t >= 1 ? b : { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t), o: mix(a.o, b.o, t) };
const f = (n: number) => Math.round(n * 10) / 10;

function box(r: R, z?: number, dy = 0): React.CSSProperties {
  return {
    transform: `translate3d(${f(r.x)}px,${f(r.y + dy)}px,0)`,
    width: f(r.w),
    height: f(r.h),
    opacity: Math.round(r.o * 1000) / 1000,
    visibility: r.o < 0.004 ? 'hidden' : 'visible',
    zIndex: z,
  };
}

// ---------- Geometria: um desenho largo e um em pé (celular) ----------------------

type Geo = {
  compact: boolean;
  W: number;
  H: number;
  ox: number;
  oy: number;
  CW: number;
  CH: number;
  req: R;
  statusY: number;
  chipsY: number;
  /** poses do card da empresa nas etapas 0, 1, 2 e 3 */
  card: (i: number) => [R, R, R, R];
  /** poses do canal nas etapas 2 e 3 */
  chan: (i: number) => [R, R];
  /** conversa (etapa 2) e convite (etapa 3) */
  panel: [R, R];
  slot: (col: number, slot: number, k: number) => R;
  col: (col: number, k: number) => R;
  maxSlot: (k: number) => number;
  rev: R;
};

const WIDE: Geo = {
  compact: false,
  W: 760,
  H: 520,
  ox: 20,
  oy: 54,
  CW: 720,
  CH: 448,
  req: rect(0, 0, 720, 44),
  statusY: 56,
  chipsY: 54,
  card: (i) => {
    const node = rect(0, 70 + i * 84, 230, 56);
    return [rect(0, 92 + i * 78, 720, 64), rect(0, 104 + i * 78, 720, 64), node, i === 0 ? rect(334, 76, 370, 56) : { ...node, o: 0.3 }];
  },
  chan: (i) => [rect(296, 78 + i * 84, 136, 40), rect(262, 112 + i * 52, 40, 40, i === 0 ? 1 : 0.5)],
  panel: [rect(500, 70, 220, 322), rect(318, 60, 402, 328)],
  slot: (c, s) => rect(c * 146 + 6, 38 + s * 64, 124, 56),
  col: (c, k) => rect(c * 146, 0, 136, mix(448, 248, k)),
  maxSlot: (k) => mix(4.4, 2, k),
  rev: rect(0, 262, 720, 186),
};

const lane = (k: number) => [mix(86, 52, k), mix(10, 6, k)];
const COMPACT: Geo = {
  compact: true,
  W: 360,
  H: 532,
  ox: 14,
  oy: 48,
  CW: 332,
  CH: 470,
  req: rect(0, 0, 332, 64),
  statusY: 76,
  chipsY: 74,
  card: (i) => {
    const node = rect((i % 2) * 172, 20 + Math.floor(i / 2) * 58, 160, 48);
    return [rect(0, 110 + i * 74, 332, 60), rect(0, 120 + i * 74, 332, 60), node, i === 0 ? rect(12, 212, 308, 50) : { ...node, o: 0.3 }];
  },
  chan: (i) => [rect(i * 84, 186, 80, 38), rect(72 + i * 50, 150, 38, 38, i === 0 ? 1 : 0.5)],
  panel: [rect(0, 286, 332, 184), rect(0, 200, 332, 270)],
  slot: (c, s, k) => {
    const [lh, g] = lane(k);
    return rect(84 + s * 126, c * (lh + g) + 8, 120, lh - 16);
  },
  col: (c, k) => {
    const [lh, g] = lane(k);
    return rect(0, c * (lh + g), 332, lh);
  },
  maxSlot: () => 1,
  rev: rect(0, 292, 332, 178),
};

function curve(x1: number, y1: number, x2: number, y2: number, vertical: boolean) {
  if (vertical) {
    const m = f((y1 + y2) / 2);
    return `M${f(x1)} ${f(y1)}C${f(x1)} ${m} ${f(x2)} ${m} ${f(x2)} ${f(y2)}`;
  }
  const m = f((x1 + x2) / 2);
  return `M${f(x1)} ${f(y1)}C${m} ${f(y1)} ${m} ${f(y2)} ${f(x2)} ${f(y2)}`;
}

// ---------- A cena ---------------------------------------------------------------

function Scene({ p: raw, still = false, paused = false, fade = 1, maxH }: { p: number; still?: boolean; paused?: boolean; fade?: number; maxH?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ compact: boolean; scale: number; ready: boolean }>({ compact: false, scale: 1, ready: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (!w) return;
      const compact = w < 600;
      const g = compact ? COMPACT : WIDE;
      const scale = Math.round(Math.min(w / g.W, maxH ? maxH / g.H : 9, compact ? 1.2 : 1.1) * 1000) / 1000;
      setFit((s) => (s.ready && s.compact === compact && s.scale === scale ? s : { compact, scale, ready: true }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxH]);

  const g = fit.compact ? COMPACT : WIDE;
  const p = clamp(raw, 0, 5.999);
  // T[i]: quanto da passagem para a etapa i já aconteceu (os primeiros 38% da etapa)
  const T = [0, 1, 2, 3, 4, 5].map((i) => (i === 0 ? 1 : ease(seg(p, i, i + 0.38))));
  const k = T[5];
  const adv4 = (i: number) => ease(seg(p, 4.46 + i * 0.06, 4.72 + i * 0.06));
  const adv5 = (i: number) => ease(seg(p, 5.14 + i * 0.06, 5.42 + i * 0.06));

  // empresas
  const cards = COMPANIES.map((_, i) => {
    const [a, b, c, d] = g.card(i);
    let r = mixR(mixR(mixR(a, b, T[1]), c, T[2]), d, T[3]);
    const col = i < 3 ? 2 - i + adv4(i) + adv5(i) : adv5(3);
    const slot = i < 3 ? 0 : 1 - adv4(3);
    r = mixR(r, g.slot(col, slot, k), T[4]);
    r = { ...r, o: r.o * seg(p, 0.58 + i * 0.08, 0.7 + i * 0.08) };
    const lift = Math.sin(Math.PI * adv4(i)) + Math.sin(Math.PI * adv5(i));
    return { r, lift, hl: seg(p, 1.46 + i * 0.08, 1.62 + i * 0.08) };
  });
  const rowness = 1 - T[2];
  const won = seg(p, 5.46, 5.6);

  // canais
  const chans = CHANNELS.map((_, i) => {
    const [a, b] = g.chan(i);
    const r = mixR(a, b, T[3]);
    return { ...r, o: r.o * seg(p, 2.08 + i * 0.05, 2.28 + i * 0.05) * (1 - seg(p, 4, 4.16)) };
  });
  const chanLabel = 1 - seg(p, 3, 3.16);

  // conversa -> convite -> some dentro do card do pipeline
  let panel = mixR(g.panel[0], g.panel[1], T[3]);
  panel = mixR(panel, g.slot(2, 0, 0), T[4]);
  panel = { ...panel, o: seg(p, 2.12, 2.34) * (1 - seg(p, 4, 4.24)) };
  const convO = 1 - seg(p, 3, 3.14);
  const meetO = seg(p, 3.2, 3.4) * (1 - seg(p, 4, 4.1));
  const confirmed = seg(p, 3.56, 3.7);

  // linhas
  const vertical = g.compact;
  const linkO = 1 - seg(p, 3, 3.14);
  const feedO = 1 - seg(p, 4, 4.14);
  const links = LINKS.map((l, n) => {
    const a = cards[l.c].r;
    const b = chans[l.ch];
    const d = vertical
      ? curve(a.x + a.w * (l.c < 2 ? 0.28 : 0.72) + l.a, a.y + a.h, b.x + b.w / 2 + l.b, b.y, true)
      : curve(a.x + a.w, a.y + a.h / 2 + l.a, b.x, b.y + b.h / 2 + l.b, false);
    return { d, draw: ease(seg(p, 2.2 + n * 0.04, 2.52 + n * 0.04)), o: linkO, back: n % 2 === 1, n };
  });
  const feeds = chans.map((b, i) => {
    const t = 0.2 + 0.2 * i;
    const d = vertical
      ? curve(b.x + b.w / 2, b.y + b.h, panel.x + panel.w * t, panel.y, true)
      : curve(b.x + b.w, b.y + b.h / 2, panel.x, panel.y + panel.h * (0.04 + t), false);
    return { d, draw: ease(seg(p, 2.36 + i * 0.04, 2.66 + i * 0.04)), o: feedO * (i === 0 ? 1 : mix(1, 0.5, T[3])), back: i % 2 === 0, n: i + LINKS.length };
  });
  const lines = [...links, ...feeds];

  // receita
  const count = easeOut(seg(p, 5.5, 5.95));
  const revenue = Math.round((FUNNEL[3][1] * CONTRACT * count) / 1000) * 1000;

  // título da janela: o antigo sai antes de o novo entrar, para não sobrepor texto
  const tIn = (i: number) => (i === 0 ? 1 : seg(T[i], 0.55, 1));
  const tOut = (i: number) => 1 - seg(T[i], 0, 0.45);
  const titles: [string, number][] = [
    ['cnpj.codehall.io/explorer', tOut(2)],
    ['canais de contato', tIn(2) * tOut(3)],
    ['agenda', tIn(3) * tOut(4)],
    ['pipeline de vendas', tIn(4)],
  ];
  const tokens = p < 0.05 ? 0 : Math.min(TOKENS.length, Math.floor((p - 0.05) / 0.09) + 1);
  const reqO = mix(1, 0.5, T[1]) * (1 - T[2]);
  const statusO = seg(p, 0.46, 0.54) * (1 - seg(p, 1, 1.12));
  const chipsO = seg(p, 1.1, 1.3) * (1 - seg(p, 2, 2.14));
  const picked = seg(p, 1.36, 1.5);
  const labelsO = seg(p, 2.2, 2.4) * (1 - seg(p, 3, 3.12));

  return (
    <div
      ref={ref}
      className="lp-flow-scene"
      data-ready={fit.ready}
      data-paused={paused || still}
      aria-hidden="true"
      style={{ height: Math.round(g.H * fit.scale) }}
    >
      <div className="lp-flow-canvas" style={{ width: g.W, height: g.H, marginLeft: -g.W / 2, transform: `scale(${fit.scale})` }}>
        <div className="lp-window absolute inset-0">
          <div className="flex items-center gap-3 border-b border-white/[0.06] px-3.5" style={{ height: g.compact ? 34 : 36 }}>
            <span className="lp-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="relative mx-auto h-[22px] w-[190px] rounded-md bg-white/[0.04]">
              {titles.map(([t, o]) => (
                <span key={t} className="mono absolute inset-0 flex items-center justify-center text-[11px] text-ash" style={{ opacity: f(o * 100) / 100 }}>
                  {t}
                </span>
              ))}
            </span>
            <span className="w-[39px] shrink-0" />
          </div>
        </div>

        <div className="absolute" style={{ left: g.ox, top: g.oy, width: g.CW, height: g.CH, opacity: fade }}>
          {/* Conexões: hairlines com um pulso de luz correndo */}
          <svg className="absolute inset-0 overflow-visible" width={g.CW} height={g.CH} viewBox={`0 0 ${g.CW} ${g.CH}`} fill="none">
            {lines.map((l) =>
              l.draw * l.o < 0.004 ? null : (
                <g key={l.n} opacity={f(l.o * 100) / 100}>
                  <path d={l.d} pathLength={1} stroke="rgba(255,255,255,0.11)" strokeWidth={1} strokeDasharray="1" strokeDashoffset={f((1 - l.draw) * 1000) / 1000} />
                  {!still && l.draw > 0.98 && (
                    <path
                      d={l.d}
                      pathLength={1}
                      className={`lp-flow-pulse${l.back ? ' is-back' : ''}`}
                      style={{ '--t': `${2.4 + (l.n % 4) * 0.35}s`, '--dl': `${-(l.n * 0.47) % 2.4}s` } as React.CSSProperties}
                    />
                  )}
                </g>
              ),
            )}
          </svg>

          {/* Busca */}
          <div className="lp-flow-el mono lp-req" style={{ ...box({ ...g.req, o: reqO }, 1, -10 * T[2]), fontSize: 12 }}>
            <span className="lp-method">GET</span>
            /v1/prospeccao
            {TOKENS.slice(0, tokens).map(([key, v], i) => (
              <span key={key} className="lp-tok" style={still ? { animation: 'none' } : undefined}>
                <span className="text-ash">{i ? '&' : '?'}</span>
                <b>{key}</b>={v}
              </span>
            ))}
            {!still && p < 0.44 && <span className="lp-caret" />}
          </div>
          <div
            className="lp-flow-el mono flex items-center gap-x-4 whitespace-nowrap text-[11.5px] text-ash"
            style={box({ x: 0, y: g.statusY, w: g.CW, h: 22, o: statusO })}
          >
            <span className="flex items-center gap-1.5 text-mist">
              <span className="lp-status-dot" />
              200 OK
            </span>
            <span>
              total <span className="text-mist">2.117</span>
            </span>
            <span>X-Credits-Used: 4</span>
          </div>

          {/* Nichos */}
          <div className="lp-flow-el flex items-center" style={{ ...box({ x: 0, y: g.chipsY, w: g.CW, h: 28, o: chipsO }), gap: g.compact ? 4 : 8 }}>
            {NICHES.map(([name, n], i) => {
              const on = i === 1 ? picked : 0;
              return (
                <span
                  key={name}
                  className="lp-flow-chip"
                  style={{
                    borderColor: `rgba(255,255,255,${f(mix(0.08, 0.22, on) * 100) / 100})`,
                    background: `rgba(255,255,255,${f(mix(0, 0.05, on) * 100) / 100})`,
                    fontSize: g.compact ? 10 : 11.5,
                    padding: g.compact ? '3px 7px' : '4px 11px',
                  }}
                >
                  {i === 1 && <i className="lp-flow-dot" style={{ width: 5 * on, marginRight: 6 * on, opacity: on }} />}
                  <span style={{ color: on > 0.5 ? '#f7f8f8' : undefined }}>{name}</span>
                  <span className="mono text-ash">{nf.format(n)}</span>
                </span>
              );
            })}
          </div>

          {/* Rótulos das colunas na etapa dos canais (só no desenho largo) */}
          {!g.compact &&
            (
              [
                ['Empresas', 0],
                ['Canais', 296],
                ['Conversa', 500],
              ] as const
            ).map(([t, x]) => (
              <div key={t} className="lp-flow-el text-[11px] text-ash" style={box({ x, y: 38, w: 120, h: 16, o: labelsO })}>
                {t}
              </div>
            ))}

          {/* Pipeline: colunas (ou raias, no celular) */}
          {STAGES.map((name, c) => (
            <div key={name} className="lp-flow-el lp-flow-col" data-lane={g.compact} data-won={c === 4 && won > 0.5} style={box({ ...g.col(c, k), o: T[4] }, 0, (1 - T[4]) * 12)}>
              <span className="lp-flow-col-h">
                <i style={c === 4 ? { background: 'var(--color-pulse-green)' } : c === 2 ? { background: 'rgb(var(--accent-rgb))' } : undefined} />
                {name}
              </span>
            </div>
          ))}
          {(
            [
              [0, 2 - adv4(3) - adv5(3)],
              [0, 3 - adv4(3) - adv5(3)],
              [1, 1],
              [1, 2],
              [2, 1],
              [3, 1],
              [4, 1],
              [4, 2],
              [0, 4 - adv4(3) - adv5(3)],
              [1, 3],
              [2, 2],
              [3, 2],
            ] as const
          ).map(([c, s], n) => (
            <div key={n} className="lp-flow-el lp-flow-ghost" style={box({ ...g.slot(c, s, k), o: T[4] * clamp(g.maxSlot(k) + 1 - s) * (1 - s * 0.14) }, 1, (1 - T[4]) * 12)}>
              <i style={{ width: `${62 - (n % 3) * 9}%` }} />
              <i style={{ width: `${38 + (n % 2) * 12}%` }} />
            </div>
          ))}

          {/* Canais */}
          {CHANNELS.map((ch, i) => (
            <div key={ch.label} className="lp-flow-el lp-flow-chan" style={{ ...box(chans[i], 2, (1 - seg(p, 2.08 + i * 0.05, 2.28 + i * 0.05)) * 8), paddingLeft: f(mix(g.compact ? 7 : 12, (chans[i].w - 16) / 2, T[3])), gap: g.compact ? 5 : 8 }}>
              <ch.Icon size={14} strokeWidth={1.6} style={{ color: ch.color, opacity: 0.9 }} className="shrink-0" />
              <span className="truncate" style={{ opacity: chanLabel, fontSize: g.compact ? 10 : 12 }}>
                {ch.label}
              </span>
            </div>
          ))}

          {/* Conversa que vira convite */}
          <div className="lp-flow-el lp-flow-panel" style={box(panel, 2)}>
            <div className="absolute inset-0 flex flex-col" style={{ opacity: convO, visibility: convO < 0.01 ? 'hidden' : 'visible' }}>
              <div className="flex h-[34px] shrink-0 items-center gap-2 border-b border-white/[0.06] px-3 text-[12px]">
                <MessageCircle size={13} strokeWidth={1.6} style={{ color: CHANNELS[0].color }} />
                <span className="text-mist" style={{ fontWeight: 510 }}>
                  Nuvem Code
                </span>
                <span className="ml-auto text-[11px] text-ash">WhatsApp</span>
              </div>
              <div className="flex flex-col gap-2 p-3">
                {BUBBLES.map(([out, text], n) => {
                  const b = seg(p, 2.5 + n * 0.13, 2.62 + n * 0.13);
                  return (
                    <div key={n} className="lp-flow-bubble" data-out={out} style={{ opacity: b, transform: `translateY(${f((1 - b) * 6)}px)` }}>
                      {text}
                    </div>
                  );
                })}
              </div>
              {!g.compact && (
                <div className="mt-auto border-t border-white/[0.06] px-3 py-1.5">
                  {(
                    [
                      [Mail, CHANNELS[1].color, 'Alfa Digital', 'respondeu o e-mail'],
                      [Phone, CHANNELS[2].color, 'Bitwise', 'retornar às 16h'],
                    ] as const
                  ).map(([Icon, color, who, what], n) => (
                    <div key={who} className="flex h-[30px] items-center gap-2 text-[11.5px]" style={{ opacity: seg(p, 2.78 + n * 0.08, 2.9 + n * 0.08) }}>
                      <Icon size={12} strokeWidth={1.6} style={{ color }} className="shrink-0" />
                      <span className="text-mist">{who}</span>
                      <span className="truncate text-ash">{what}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className="absolute inset-0 flex flex-col px-4 pb-3.5"
              style={{ paddingTop: g.compact ? 72 : 86, opacity: meetO, visibility: meetO < 0.01 ? 'hidden' : 'visible', minWidth: 300 }}
            >
              <div className="flex items-center gap-3">
                <div className="lp-flow-date">
                  <span>qui</span>
                  <b>3</b>
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] text-white" style={{ fontWeight: 510 }}>
                    Apresentação · 30 min
                  </div>
                  <div className="mono mt-0.5 truncate text-[11px] text-fog">qui, 3 dez · 14:00 às 14:30</div>
                </div>
              </div>
              <div className="mt-3 space-y-2 border-t border-white/[0.06] pt-3 text-[12px]">
                <div className="flex items-center gap-2">
                  <span className="lp-flow-avatar">MS</span>
                  <span className="text-mist">Marina S.</span>
                  <span className="truncate text-ash">sócia-administradora</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="lp-flow-avatar">VC</span>
                  <span className="text-mist">Você</span>
                  <span className="truncate text-ash">organizador</span>
                </div>
                <div className="flex items-center gap-2 text-fog">
                  <span className="flex w-[22px] justify-center">
                    <Video size={13} strokeWidth={1.6} />
                  </span>
                  <span className="mono truncate text-[11px]">videochamada · nvc-4•••-21</span>
                </div>
              </div>
              <div className="relative mt-auto h-[26px] text-[11.5px]">
                <span className="lp-flow-state" style={{ opacity: 1 - confirmed }}>
                  <i className="bg-white/30" />
                  Convite enviado
                </span>
                <span className="lp-flow-state text-mist" style={{ opacity: confirmed }}>
                  <i style={{ background: 'var(--color-pulse-green)' }} />
                  Confirmada pela Marina
                </span>
              </div>
            </div>
          </div>

          {/* Empresas: linha da busca -> nó -> dentro do convite -> card do pipeline */}
          {COMPANIES.map((co, i) => {
            const { r, lift, hl } = cards[i];
            const w = i === 0 ? won : 0;
            const edge = w > 0 ? `rgba(39,166,68,${f(mix(0.15, 0.5, w) * 100) / 100})` : `rgba(255,255,255,${f(mix(0.075, 0.15, hl) * 100) / 100})`;
            const dot = hl * rowness;
            return (
              <div
                key={co.cnpj}
                className="lp-flow-el lp-flow-card"
                style={{
                  ...box(r, lift > 0.02 ? 6 : 4, -5 * lift),
                  borderColor: edge,
                  boxShadow: lift > 0.02 ? `0 ${f(14 * lift)}px ${f(26 * lift)}px -14px rgba(0,0,0,0.9)` : undefined,
                }}
              >
                <div className="flex h-full min-w-0 flex-col justify-center pl-3" style={{ paddingRight: f(mix(10, g.compact ? 74 : 300, rowness)) }}>
                  <div className="flex min-w-0 items-center">
                    <i className="lp-flow-dot" style={{ width: f(5 * dot), marginRight: f(7 * dot), opacity: dot }} />
                    <span className="truncate text-[12px] text-mist" style={{ fontWeight: 510 }}>
                      {co.nome}
                    </span>
                  </div>
                  <div className="mono relative mt-0.5 h-[15px] text-[10.5px]">
                    <span className="absolute inset-0 truncate text-ash" style={{ opacity: 1 - w }}>
                      {co.cnpj} · {co.local}
                    </span>
                    {i === 0 && w > 0 && (
                      <span className="absolute inset-0 flex items-center gap-1 text-mist" style={{ opacity: w }}>
                        <Check size={11} strokeWidth={2.2} style={{ color: 'var(--color-pulse-green)' }} />
                        R$ 48.000/ano
                      </span>
                    )}
                  </div>
                </div>
                {rowness > 0.01 && (
                  <>
                    {!g.compact && (
                      <div className="mono absolute right-[92px] top-1/2 w-[190px] -translate-y-1/2 text-[11px]" style={{ opacity: rowness }}>
                        <div className="truncate text-fog">{co.tel}</div>
                        <div className="truncate text-ash">{co.email}</div>
                      </div>
                    )}
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[11.5px] text-fog" style={{ opacity: rowness }}>
                      {co.abertura}
                    </div>
                  </>
                )}
              </div>
            );
          })}

          {/* Receita */}
          <div className="lp-flow-el lp-flow-panel" style={box({ ...g.rev, o: k }, 3, (1 - k) * 16)}>
            <div className={g.compact ? 'flex h-full flex-col justify-between p-3' : 'grid h-full grid-cols-[236px_minmax(0,1fr)] items-center gap-9 px-6'}>
              <div>
                <div className="text-[11.5px] text-ash">Receita nova em 12 meses</div>
                <div className="mt-1 tabular-nums tracking-[-0.03em] text-white" style={{ fontWeight: 510, fontSize: g.compact ? 25 : 34, lineHeight: 1.1 }}>
                  R$ {nf.format(revenue)}
                </div>
                <div className="mono mt-1.5 text-[10.5px] text-ash">
                  <span className="text-mist">{Math.round(FUNNEL[3][1] * count)}</span> contratos × R$ 48.000/ano
                </div>
              </div>
              <div className={g.compact ? 'space-y-1' : 'space-y-2.5'}>
                {FUNNEL.map(([label, n, w], i) => {
                  const c = easeOut(seg(p, 5.42 + i * 0.07, 5.78 + i * 0.07));
                  return (
                    <div key={label} className="grid grid-cols-[104px_minmax(0,1fr)_40px] items-center gap-3 text-[11.5px]">
                      <span className="truncate text-fog">{label}</span>
                      <span className="lp-flow-bar">
                        <i style={{ transform: `scaleX(${f(w * c * 1000) / 1000})`, background: i === 3 ? 'rgb(var(--accent-rgb))' : undefined }} />
                      </span>
                      <span className="mono text-right tabular-nums text-mist">{nf.format(Math.round(n * c))}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Seção: escolhe quem dirige a cena -------------------------------------

type Mode = 'scroll' | 'auto' | 'static';

export function RevenueFlow() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cur = useRef(0.97);
  const [mode, setMode] = useState<Mode | null>(null);
  const [p, setP] = useState(0.97); // sem JS, fica a busca já respondida
  const [live, setLive] = useState(false);
  const [maxH, setMaxH] = useState<number | undefined>(undefined);
  const jump = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const tall = window.matchMedia(TALL);
    const pick = () => {
      setMode(reduce.matches ? 'static' : tall.matches ? 'scroll' : 'auto');
      setMaxH(!reduce.matches && tall.matches ? window.innerHeight - NAV - 104 : undefined);
    };
    pick();
    reduce.addEventListener('change', pick);
    tall.addEventListener('change', pick);
    window.addEventListener('resize', pick);
    return () => {
      reduce.removeEventListener('change', pick);
      tall.removeEventListener('change', pick);
      window.removeEventListener('resize', pick);
    };
  }, []);

  // Desktop: o scroll dá o alvo e a cena o persegue com um atraso suave.
  useEffect(() => {
    if (mode !== 'scroll') return;
    const el = track.current;
    if (!el) return;
    let raf = 0;
    let running = false;
    let visible = false;
    const span = () => (el.offsetHeight - (window.innerHeight - NAV)) * 0.96;
    const target = () => {
      const s = NAV - el.getBoundingClientRect().top;
      // a digitação acontece enquanto a cena sobe; ao grudar, a resposta já chegou
      if (s < 0) return 0.6 * clamp(1 + s / (window.innerHeight * 0.55));
      return 0.6 + 5.4 * clamp(s / span());
    };
    const tick = () => {
      const t = target();
      const d = t - cur.current;
      if (Math.abs(d) < 0.0008) {
        cur.current = t;
        running = false;
      } else {
        cur.current += d * 0.14;
        raf = requestAnimationFrame(tick);
      }
      setP(cur.current);
    };
    const kick = () => {
      if (!visible || running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      setLive(visible);
      if (visible) kick();
    });
    io.observe(el);
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    jump.current = (i) => {
      const top = el.getBoundingClientRect().top + window.scrollY - NAV;
      window.scrollTo({ top: top + (Math.max(0, i + 0.5 - 0.6) / 5.4) * span(), behavior: 'smooth' });
    };
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
    };
  }, [mode]);

  // Telas pequenas: loop por tempo, só enquanto a cena está na tela.
  useEffect(() => {
    if (mode !== 'auto') return;
    const el = stage.current;
    if (!el) return;
    const PER_STEP = 3600;
    let raf = 0;
    let last = 0;
    let started = false;
    const tick = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 0;
      last = now;
      cur.current += dt / PER_STEP;
      if (cur.current >= 6.5) cur.current = 0;
      setP(cur.current);
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        setLive(e.isIntersecting);
        if (!e.isIntersecting) return;
        if (!started) {
          started = true;
          cur.current = 0;
        }
        last = 0;
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    jump.current = (i) => {
      cur.current = i;
      setP(i);
    };
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [mode]);

  const head = (
    <>
      <div className="lp-label">Da busca à receita</div>
      <h2 id="fluxo" className="lp-h2 mt-5" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.25rem)' }}>
        Do primeiro filtro <span className="dim">ao contrato fechado.</span>
      </h2>
    </>
  );
  const note = 'Exemplo ilustrativo. O CNPJ Data entrega a lista e os dados; os canais, a agenda e o CRM são os que você já usa.';

  if (mode === 'static') {
    return (
      <section className="lp-section" aria-labelledby="fluxo">
        <div className={`${WRAP} py-20 sm:py-28`}>
          {head}
          <ol className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.tag} className="min-w-0">
                <div className="mono text-[11.5px] text-ash">
                  0{i + 1} <span className="text-fog">{s.tag}</span>
                </div>
                <h3 className="mt-2 text-[17px] tracking-[-0.015em] text-white" style={{ fontWeight: 510 }}>
                  {s.title}
                </h3>
                <p className="mb-6 mt-1.5 text-[14px] leading-relaxed text-fog">{s.text}</p>
                <Scene p={i + 0.985} still />
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-xl text-[12px] leading-relaxed text-ash">{note}</p>
        </div>
      </section>
    );
  }

  const active = clamp(Math.floor(p), 0, 5);
  const fade = mode === 'auto' ? Math.min(seg(p, 0, 0.06), 1 - seg(p, 6.28, 6.46)) : 1;

  return (
    <section className="lp-section" aria-labelledby="fluxo">
      <div ref={track} className="lp-flow-track">
        <div className="lp-flow-sticky">
          <div className={`${WRAP} grid items-center gap-x-14 gap-y-8 lg:grid-cols-[360px_minmax(0,1fr)]`}>
            <div className="min-w-0">
              {head}
              <div className="lp-flow-rail mt-8">
                {STEPS.map((s, i) => (
                  <button key={s.tag} type="button" aria-label={`Etapa ${i + 1}: ${s.tag}`} aria-current={i === active ? 'step' : undefined} onClick={() => jump.current(i)}>
                    <i style={{ transform: `scaleX(${f(clamp(p - i) * 1000) / 1000})` }} />
                  </button>
                ))}
              </div>
              <ol className="lp-flow-steps mt-5">
                {STEPS.map((s, i) => (
                  <li key={s.tag} data-on={i === active}>
                    <div className="mono text-[11.5px] text-ash">
                      0{i + 1} / 06 <span className="ml-1.5 text-fog">{s.tag}</span>
                    </div>
                    <h3 className="mt-2.5 text-[19px] tracking-[-0.018em] text-white" style={{ fontWeight: 510 }}>
                      {s.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-fog">{s.text}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div ref={stage} className="min-w-0">
              <Scene p={p} paused={!live} fade={fade} maxH={maxH} />
              <p className="mx-auto mt-4 max-w-lg text-center text-[11.5px] leading-relaxed text-ash">{note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
