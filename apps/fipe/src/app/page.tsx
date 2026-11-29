import Link from 'next/link';
import { ArrowRight, Boxes, Gauge, History, Layers, ScrollText, Search } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { Reveal } from '@/components/landing/Fx';
import { ApiShowcase, AuditLog, Faq, HeroMock, type HeroVehicle } from '@/components/landing/Sections';
import { getSessionUser } from '@/lib/auth';
import { dataGet } from '@/lib/data';
import { SIGNUP_BONUS_CREDITS } from '@/lib/env';

export const dynamic = 'force-dynamic';

const WRAP = 'mx-auto w-full max-w-page px-5 sm:px-8';
const nf = new Intl.NumberFormat('pt-BR');

function SectionHead({ label, title, children }: { label: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Reveal>
      <div className="lp-label">{label}</div>
      <div className="mt-5 grid items-end gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <h2 className="lp-h2">{title}</h2>
        {children ? <p className="lp-lead max-w-md lg:pb-1">{children}</p> : null}
      </div>
    </Reveal>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="lp-bullets mt-7 space-y-2.5 text-[14px] leading-relaxed text-mist">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

// Veículos do hero: histórico real tirado da base a cada render.
const FEATURED: [string, string, number][] = [
  ['carros', '004517-9', 2022],
  ['motos', '811147-2', 2023],
  ['caminhoes', '509284-1', 2020],
];

async function heroVehicles(): Promise<HeroVehicle[]> {
  const out = await Promise.all(
    FEATURED.map(async ([tipo, codigo, ano]) => {
      try {
        const h = await dataGet<any>('/api/data/historico', { codigo_fipe: codigo, ano_modelo: ano });
        const s0 = h.serie[0];
        return {
          tipo,
          codigo_fipe: codigo,
          ano,
          marca: s0.marca_nome,
          modelo: s0.modelo_nome,
          combustivel: s0.combustivel,
          serie: h.serie.map((x: any) => ({ mes: x.mes, valor: Number(x.valor) })),
        } as HeroVehicle;
      } catch {
        return null;
      }
    }),
  );
  return out.filter(Boolean) as HeroVehicle[];
}

async function baseNumbers() {
  try {
    const r = await dataGet<{ itens: any[] }>('/api/data/referencias');
    const latest = r.itens[0];
    const total = r.itens.reduce((a, x) => a + x.precos, 0);
    return {
      latest: latest?.mes as string | undefined,
      items: [
        ['preços na base', total, 'carros, motos e caminhões'],
        ['meses de histórico', r.itens.length, 'e crescendo todo dia, para trás'],
        ['preços no último mês', latest?.precos ?? 0, latest?.mes ?? ''],
        ['carros no último mês', latest?.carros ?? 0, `+ ${(latest?.motos ?? 0).toLocaleString('pt-BR')} motos e ${(latest?.caminhoes ?? 0).toLocaleString('pt-BR')} caminhões`],
      ] as [string, number, string][],
    };
  } catch {
    return { latest: undefined, items: [] as [string, number, string][] };
  }
}

const USE_CASES = [
  { icon: Gauge, title: 'Preço por código', text: 'O valor da Tabela FIPE de um código + ano-modelo, com o mês de referência e a autenticação da consulta.', code: 'GET /v1/precos/{codigo_fipe}' },
  { icon: History, title: 'Histórico e depreciação', text: 'A série mês a mês de um veículo e a variação no período. Base para depreciação, reajuste de seguro e precificação de usados.', code: 'GET /v1/precos/{codigo_fipe}/historico' },
  { icon: Search, title: 'Busca com filtros', text: 'Por nome (“onix lt”, “cg 160”), tipo, marca, faixa de ano e de valor, combustível e 0 km. Ordene por valor ou ano.', code: 'GET /v1/busca' },
  { icon: Boxes, title: 'Lote', text: 'Até 100 veículos por chamada, com status por item. Avalie uma frota, uma carteira de seguros ou o estoque de uma revenda.', code: 'POST /v1/precos/lote' },
  { icon: Layers, title: 'Catálogo grátis', text: 'Marcas, modelos e anos para montar seus selects sem gastar crédito. Só o preço é cobrado.', code: 'GET /v1/marcas' },
  { icon: ScrollText, title: 'Auditoria', text: 'Cada requisição registrada com rota, parâmetros, status, créditos, chave e IP, no painel e via API.', code: 'GET /v1/uso' },
];

const PRICING = [
  ['1 crédito', 'por preço consultado (código + ano)'],
  ['1 crédito', 'por histórico ou por página de busca'],
  ['1 crédito', 'por item encontrado no lote'],
  ['Grátis', 'marcas, modelos, anos, meses, saldo, auditoria e 404'],
];

export default async function LandingPage() {
  const [user, vehicles, nums] = await Promise.all([getSessionUser(), heroVehicles(), baseNumbers()]);
  const bonus = nf.format(SIGNUP_BONUS_CREDITS);

  return (
    <main className="lp min-h-screen overflow-x-clip">
      <noscript>
        <style>{'.lp-reveal,.lp-row{opacity:1!important;transform:none!important;filter:none!important}'}</style>
      </noscript>

      {/* Nav */}
      <header className="lp-nav sticky top-0 z-40">
        <div className={`${WRAP} flex h-14 items-center justify-between`}>
          <Link href="/" className="flex items-center gap-2 text-[14px] text-white" style={{ fontWeight: 510 }}>
            <BrandMark size={20} />
            FIPE Data
          </Link>
          <nav className="flex items-center gap-0.5">
            <a href="#recursos" className="lp-navlink hidden md:inline">
              Recursos
            </a>
            <a href="#preco" className="lp-navlink hidden md:inline">
              Preço
            </a>
            <a href="/status" className="lp-navlink hidden md:inline">
              Cobertura
            </a>
            <Link href="/docs" className="lp-navlink">
              Docs
            </Link>
            {user ? (
              <Link href="/dashboard" className="lp-btn lp-btn-sm ml-2">
                Painel
              </Link>
            ) : (
              <>
                <Link href="/login" className="lp-navlink">
                  Entrar
                </Link>
                <Link href="/register" className="lp-btn lp-btn-sm ml-2">
                  Criar conta
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero">
        <div className={`${WRAP} pt-16 sm:pt-24`}>
          <Reveal>
            <span className="lp-pill">
              <i />
              <span className="truncate">Tabela FIPE oficial{nums.latest ? ` · ${nums.latest}` : ''}</span>
            </span>
          </Reveal>
          <Reveal delay={60}>
            <h1 className="lp-h1 mt-6 max-w-4xl">A Tabela FIPE inteira, numa API.</h1>
          </Reveal>
          <Reveal delay={120}>
            <p className="lp-lead mt-6 max-w-xl sm:text-[17px]">
              Preço, histórico mês a mês, busca com filtros e consultas em lote de carros, motos e caminhões. Para seguradoras,
              revendas, frotas e quem precifica veículo todo dia.
            </p>
          </Reveal>
          <Reveal delay={180}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={user ? '/dashboard' : '/register'} className="lp-btn">
                {user ? 'Abrir o painel' : `Começar com ${bonus} créditos grátis`}
                <ArrowRight size={15} strokeWidth={1.75} />
              </Link>
              <Link href="/docs" className="lp-btn-ghost">
                Ver a documentação
              </Link>
            </div>
          </Reveal>
          <div className="lp-stage mt-14 sm:mt-20">
            <div className="lp-stage-tilt">
              <HeroMock vehicles={vehicles} />
            </div>
            <div className="lp-stage-fade" />
          </div>
        </div>
      </section>

      {/* A base */}
      {nums.items.length > 0 && (
        <section className="lp-section">
          <div className={`${WRAP} py-20 sm:py-28`}>
            <SectionHead
              label="A base"
              title={
                <>
                  Coletada da fonte, <span className="dim">mês a mês.</span>
                </>
              }
            >
              A coleta começa pelo mês corrente e completa o histórico para trás, sem parar. O andamento é público.
            </SectionHead>
            <div className="lp-grid mt-12 grid grid-cols-2 lg:grid-cols-4">
              {nums.items.map(([label, n, sub], i) => (
                <div key={label} className="lp-cell p-5 sm:p-7">
                  <Reveal delay={i * 70}>
                    <div className="text-[26px] tabular-nums tracking-[-0.03em] text-white sm:text-[38px]" style={{ fontWeight: 510 }}>
                      {nf.format(n)}
                    </div>
                    <div className="mt-2 text-[13.5px] text-mist" style={{ fontWeight: 510 }}>
                      {label}
                    </div>
                    <div className="mt-0.5 text-[12.5px] leading-snug text-ash">{sub}</div>
                  </Reveal>
                </div>
              ))}
            </div>
            <Reveal delay={120}>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-fog">
                {['carros, motos e caminhões', 'histórico mês a mês', 'lote de 100 veículos', 'catálogo grátis'].map((f) => (
                  <span key={f}>{f}</span>
                ))}
              </div>
              <p className="mono mt-4 text-[11.5px] text-ash">
                fonte: Tabela FIPE (Fundação Instituto de Pesquisas Econômicas) · coleta contínua · andamento em{' '}
                <a href="/status" className="text-fog underline decoration-white/20 underline-offset-2 transition-colors hover:text-white">
                  /status
                </a>
              </p>
            </Reveal>
          </div>
        </section>
      )}

      {/* Recursos */}
      <section id="recursos" className="lp-section scroll-mt-14">
        <div className={`${WRAP} py-20 sm:py-28`}>
          <SectionHead
            label="Recursos"
            title={
              <>
                Do select de marca <span className="dim">ao valor da frota.</span>
              </>
            }
          />
          <div className="lp-grid mt-12 grid sm:grid-cols-2 lg:grid-cols-3">
            {USE_CASES.map((u, i) => (
              <div key={u.title} className="lp-cell lp-cell-hover flex flex-col p-6 sm:p-7">
                <Reveal delay={(i % 3) * 70} className="flex flex-1 flex-col">
                  <u.icon size={20} strokeWidth={1.5} className="lp-icon" />
                  <h3 className="mt-5 text-[15px] text-white" style={{ fontWeight: 510 }}>
                    {u.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-fog">{u.text}</p>
                  <div className="mono mt-auto break-all pt-6 text-[11.5px] text-ash">{u.code}</div>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Para devs */}
      <section className="lp-section">
        <div className={`${WRAP} grid items-center gap-x-16 gap-y-12 py-20 sm:py-28 lg:grid-cols-2`}>
          <Reveal>
            <div className="lp-label">Para devs</div>
            <h2 className="lp-h2 mt-5">REST, JSON e OpenAPI. Sem raspar o site da FIPE.</h2>
            <p className="lp-lead mt-5 max-w-md">
              Chave Bearer, campos estáveis em português, valor numérico e formatado, erros com código e request id, saldo e limite
              nos headers de toda resposta. Importe o OpenAPI no Postman ou gere o client.
            </p>
            <Bullets
              items={[
                'Código FIPE com ou sem traço; 0 km como "0km"',
                'Lote de 100 veículos com status por item',
                'Respostas em milissegundos: a base fica em memória',
                '120 requisições/minuto por chave',
              ]}
            />
            <div className="mt-8 flex items-center gap-6 text-[14px]">
              <Link href="/docs" className="lp-arrow inline-flex items-center gap-1.5 text-mist transition-colors hover:text-white">
                Documentação <ArrowRight size={14} strokeWidth={1.5} />
              </Link>
              <a href="/api/v1/openapi.json" className="mono text-[13px] text-fog transition-colors hover:text-white">
                openapi.json
              </a>
            </div>
          </Reveal>
          <Reveal delay={100} className="min-w-0">
            <ApiShowcase />
          </Reveal>
        </div>
      </section>

      {/* Auditoria */}
      <section className="lp-section">
        <div className={`${WRAP} grid items-center gap-x-16 gap-y-12 py-20 sm:py-28 lg:grid-cols-2`}>
          <Reveal className="order-2 min-w-0 lg:order-1">
            <AuditLog />
          </Reveal>
          <Reveal delay={100} className="order-1 lg:order-2">
            <div className="lp-label">Auditoria</div>
            <h2 className="lp-h2 mt-5">Cada consulta tem dono, hora e custo.</h2>
            <p className="lp-lead mt-5 max-w-md">
              Toda requisição vira uma linha: chave, rota, parâmetros, registros, créditos, status, duração e IP. Os créditos têm
              livro-razão com saldo após cada operação. Consulte no painel ou em{' '}
              <span className="mono text-[13px] text-mist">GET /v1/uso</span>.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Preço */}
      <section id="preco" className="lp-section scroll-mt-14">
        <div className={`${WRAP} py-20 sm:py-28`}>
          <SectionHead
            label="Preço"
            title={
              <>
                Paga só o preço. <span className="dim">O catálogo é grátis.</span>
              </>
            }
          >
            Ao criar a conta você ganha {bonus} créditos, sem cartão. Sem assinatura.
          </SectionHead>
          <Reveal delay={100}>
            <div className="lp-panel mt-12 overflow-hidden">
              <div className="grid gap-px bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-4">
                {PRICING.map(([p, d]) => (
                  <div key={d} className="bg-[#0c0d0e] p-6">
                    <div className="text-[20px] tracking-[-0.02em] text-white" style={{ fontWeight: 510 }}>
                      {p}
                    </div>
                    <div className="mt-1.5 text-[13.5px] leading-relaxed text-fog">{d}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.06] p-5 sm:px-6">
                <Link href="/register" className="lp-btn">
                  Criar conta grátis
                </Link>
                <Link href="/docs#creditos" className="lp-btn-ghost">
                  Como os créditos funcionam
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-section">
        <div className={`${WRAP} grid gap-x-16 gap-y-10 py-20 sm:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}>
          <Reveal>
            <div className="lp-label">Perguntas</div>
            <h2 className="lp-h2 mt-5">O que você vai querer saber.</h2>
          </Reveal>
          <Reveal delay={100}>
            <Faq
              items={[
                [
                  'De onde vêm os preços?',
                  <>Da Tabela FIPE oficial, consultada diretamente na fonte. Cada preço guarda o mês de referência e o código de autenticação da consulta.</>,
                ],
                [
                  'Quantos meses de histórico vocês têm?',
                  <>
                    A coleta começa pelo mês corrente e completa o histórico para trás, continuamente. <code className="mono text-mist">/v1/referencias</code>{' '}
                    lista os meses disponíveis; o andamento ao vivo está em{' '}
                    <a href="/status" className="text-mist underline decoration-white/20 underline-offset-2 transition-colors hover:text-white">
                      /status
                    </a>
                    .
                  </>,
                ],
                [
                  'O preço FIPE é o preço de venda?',
                  <>
                    Não. É o preço médio anunciado no mercado, usado como referência por seguradoras, financeiras e revendas. O valor
                    de uma negociação depende do estado do veículo, da região e da quilometragem.
                  </>,
                ],
                [
                  'O que acontece quando os créditos acabam?',
                  <>As rotas pagas respondem 402 com o saldo. Catálogo, meses, saldo e auditoria continuam funcionando.</>,
                ],
                ['Tem limite de uso?', <>120 requisições por minuto por chave, 50 veículos por página de busca e 100 itens por lote.</>],
              ]}
            />
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="lp-section">
        <div className={`${WRAP} flex flex-col gap-8 py-24 sm:py-32 lg:flex-row lg:items-end lg:justify-between`}>
          <Reveal>
            <h2 className="lp-h1 max-w-3xl" style={{ fontSize: 'clamp(2.25rem, 5.4vw, 4rem)' }}>
              Pare de copiar preço da FIPE na mão.
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <div className="flex flex-wrap items-center gap-3 lg:pb-3">
              <Link href={user ? '/dashboard' : '/register'} className="lp-btn">
                {user ? 'Abrir o painel' : 'Criar conta e gerar minha chave'}
                <ArrowRight size={15} strokeWidth={1.75} />
              </Link>
              <Link href="/docs" className="lp-btn-ghost">
                Documentação
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="lp-section">
        <div className={`${WRAP} flex flex-col justify-between gap-4 py-8 text-[13px] text-ash sm:flex-row sm:items-center`}>
          <span className="flex items-center gap-2">
            <BrandMark size={16} />
            <span className="text-fog">FIPE Data</span>
            <span>· por codehall</span>
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/docs" className="transition-colors hover:text-white">
              Documentação
            </Link>
            <a href="/status" className="transition-colors hover:text-white">
              Cobertura
            </a>
            <a href="/api/v1/openapi.json" className="transition-colors hover:text-white">
              OpenAPI
            </a>
            <Link href={user ? '/dashboard' : '/login'} className="transition-colors hover:text-white">
              {user ? 'Painel' : 'Entrar'}
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
