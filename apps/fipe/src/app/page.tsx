import Link from 'next/link';
import { ArrowRight, Boxes, Gauge, History, Layers, ScrollText, Search, Zap } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { HeroCanvas, PointerFx, Scramble, Ticker } from '@/components/landing/Fx';
import { ApiShowcase, AuditLog, BaseNumbers, Faq, HeroConsole, Reveal, type HeroVehicle } from '@/components/landing/Sections';
import { getSessionUser } from '@/lib/auth';
import { dataGet } from '@/lib/data';
import { SIGNUP_BONUS_CREDITS } from '@/lib/env';

export const dynamic = 'force-dynamic';

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="mono mb-4 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-brand"><span className="h-px w-6 bg-brand/60" />{children}</div>;
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="display text-[34px] sm:text-[46px]">{children}</h2>;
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

export default async function LandingPage() {
  const [user, vehicles, nums] = await Promise.all([getSessionUser(), heroVehicles(), baseNumbers()]);

  return (
    <main className="min-h-screen overflow-x-clip">
      <div className="fx-progress" />
      <PointerFx />
      <header className="sticky top-0 z-40 border-b border-white/[0.06] fx-glass">
        <div className="mx-auto flex h-14 max-w-page items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 text-[15px] text-white" style={{ fontWeight: 510 }}>
            <BrandMark size={20} />
            FIPE Data
          </Link>
          <nav className="flex items-center gap-1 text-[13px]">
            <a href="#recursos" className="hidden rounded-md px-3 py-1.5 text-mist hover:bg-white/5 sm:inline">
              Recursos
            </a>
            <a href="/status" className="hidden rounded-md px-3 py-1.5 text-mist hover:bg-white/5 sm:inline">
              Cobertura
            </a>
            <Link href="/docs" className="rounded-md px-3 py-1.5 text-mist hover:bg-white/5">
              Documentação
            </Link>
            {user ? (
              <Link href="/dashboard" className="btn-pill ml-2">
                Painel
              </Link>
            ) : (
              <>
                <Link href="/login" className="rounded-md px-3 py-1.5 text-mist hover:bg-white/5">
                  Entrar
                </Link>
                <Link href="/register" className="btn-pill ml-2">
                  Criar conta
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="relative isolate overflow-hidden">
        <div className="fx-aurora -z-10 opacity-50" />
        <HeroCanvas kind="highway" rgb="245,181,68" className="absolute inset-0 -z-10 h-full w-full" />
        <div className="fx-vignette absolute inset-0 -z-10" />
        <div className="mx-auto max-w-page px-6 pb-24 pt-24 text-center sm:pt-32">
          <Reveal>
            <span className="mono mx-auto inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-black/30 px-3.5 py-1.5 text-[11.5px] uppercase tracking-[0.16em] text-mist backdrop-blur">
              <span className="fx-live" />
              <Scramble text={`Tabela FIPE oficial${nums.latest ? ` · ${nums.latest}` : ''}`} delay={300} />
            </span>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="display mx-auto mt-7 max-w-4xl text-[48px] sm:text-[80px]" style={{ lineHeight: 0.98 }}>
              A Tabela FIPE inteira,
              <br />
              <span className="fx-gradient-text">numa API.</span>
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mx-auto mt-7 max-w-2xl text-[17px] leading-relaxed text-mist/80">
              Preço, histórico mês a mês, busca com filtros e consultas em lote de carros, motos e caminhões. Para seguradoras,
              revendas, gestão de frotas e quem precifica veículo todo dia.
            </p>
          </Reveal>
          <Reveal delay={220}>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Link href={user ? '/dashboard' : '/register'} className="btn-primary fx-btn-glow px-6 py-3 text-[15px]">
                {user ? 'Abrir o painel' : `Começar com ${SIGNUP_BONUS_CREDITS.toLocaleString('pt-BR')} créditos grátis`} <ArrowRight size={15} />
              </Link>
              <Link href="/docs" className="btn-ghost border-white/10 bg-black/30 px-5 py-3 text-[15px] backdrop-blur">
                Ver a documentação
              </Link>
            </div>
          </Reveal>
          {vehicles.length > 0 && (
            <div className="relative mx-auto mt-20 max-w-4xl">
              <div className="fx-halo" />
              <div className="fx-rise">
                <div className="fx-tilt" data-tilt="4">
                  <div className="fx-border-spin" style={{ boxShadow: '0 30px 120px -20px rgb(245 181 68 / 0.35)' }}>
                    <HeroConsole vehicles={vehicles} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="fx-fade-b pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40" />
      </section>

      <Ticker
        items={[
          ...nums.items.slice(0, 3).map(([l, n]) => `${n.toLocaleString('pt-BR')} ${l}`),
          'carros · motos · caminhões',
          'histórico mês a mês',
          'lote de 100 veículos',
          'catálogo grátis',
          'cobertura ao vivo em /status',
        ]}
      />

      {nums.items.length > 0 && (
        <section className="fx-sep">
          <div className="mx-auto max-w-page px-6 py-20">
            <Reveal>
              <SectionLabel>a base</SectionLabel>
              <H2>Coletada da fonte, mês a mês.</H2>
            </Reveal>
            <div className="mt-10">
              <BaseNumbers items={nums.items} note="fonte: Tabela FIPE (Fundação Instituto de Pesquisas Econômicas) · coleta contínua · andamento em /status" />
            </div>
          </div>
        </section>
      )}

      <section id="recursos" className="fx-sep relative isolate">
        <div className="fx-glow-tl -z-10" />
        <div className="mx-auto max-w-page px-6 py-28">
          <Reveal>
            <SectionLabel>o que dá pra fazer</SectionLabel>
            <H2>Do select de marca ao valor da frota.</H2>
          </Reveal>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {USE_CASES.map((u, i) => (
              <Reveal key={u.title} delay={i * 60}>
                <div className="card fx-spot group h-full p-7 transition-transform duration-500 hover:-translate-y-1">
                  <div className="fx-chip">
                    <u.icon size={18} />
                  </div>
                  <h3 className="mt-4 text-[17px] text-white" style={{ fontWeight: 510 }}>
                    {u.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-fog">{u.text}</p>
                  <div className="mono mt-5 inline-flex rounded-md border border-white/[0.07] bg-void/60 px-2 py-1 text-[11.5px] text-fog">{u.code}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="fx-sep">
        <div className="mx-auto grid max-w-page items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <Reveal>
            <SectionLabel>para devs</SectionLabel>
            <H2>REST, JSON e OpenAPI. Sem raspar o site da FIPE.</H2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fog">
              Chave Bearer, campos estáveis em português, valor numérico e formatado, erros com código e request id, headers de saldo
              e de limite em toda resposta. Importe o OpenAPI no Postman ou gere o client.
            </p>
            <ul className="mt-6 space-y-2.5 text-[14px] text-mist">
              {['Código FIPE com ou sem traço; 0 km como "0km"', 'Lote de 100 veículos com status por item', 'Respostas em milissegundos: a base fica em memória', '120 requisições/minuto por chave'].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex gap-5 text-[14px]">
              <Link href="/docs" className="inline-flex items-center gap-1.5 text-mist hover:text-white">
                Documentação <ArrowRight size={15} />
              </Link>
              <a href="/api/v1/openapi.json" className="mono inline-flex items-center gap-1.5 text-[13px] text-fog hover:text-white">
                openapi.json
              </a>
            </div>
          </Reveal>
          <ApiShowcase />
        </div>
      </section>

      <section className="fx-sep">
        <div className="mx-auto grid max-w-page items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <AuditLog />
          </div>
          <Reveal className="order-1 lg:order-2">
            <SectionLabel>auditável por padrão</SectionLabel>
            <H2>Cada consulta tem dono, hora e custo.</H2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fog">
              Toda requisição vira uma linha: chave, rota, parâmetros, registros, créditos, status, duração e IP. Os créditos têm
              livro-razão com saldo após cada operação. Consulte no painel ou em <span className="mono text-[13px] text-mist">GET /v1/uso</span>.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="fx-sep">
        <div className="mx-auto max-w-page px-6 py-24">
          <div className="fx-border-spin mx-auto max-w-3xl" style={{ boxShadow: '0 30px 120px -30px rgb(245 181 68 / 0.3)' }}>
          <div className="card p-8 sm:p-10">
            <Reveal>
              <SectionLabel>preço</SectionLabel>
              <h3 className="display text-[30px]">Paga só o preço. O catálogo é grátis.</h3>
              <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-fog">
                Ao criar a conta você ganha {SIGNUP_BONUS_CREDITS.toLocaleString('pt-BR')} créditos, sem cartão.
              </p>
              <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-graphite bg-graphite sm:grid-cols-2">
                {[
                  ['1 crédito', 'por preço consultado (código + ano)'],
                  ['1 crédito', 'por histórico ou por página de busca'],
                  ['1 crédito', 'por item encontrado no lote'],
                  ['grátis', 'marcas, modelos, anos, meses, saldo, auditoria e 404'],
                ].map(([p, d]) => (
                  <div key={d} className="bg-carbon p-4">
                    <div className="text-[15px] text-white" style={{ fontWeight: 510 }}>
                      {p}
                    </div>
                    <div className="mt-0.5 text-[13px] text-fog">{d}</div>
                  </div>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/register" className="btn-primary fx-btn-glow px-6 py-2.5">
                  Criar conta grátis
                </Link>
                <Link href="/docs#creditos" className="btn-ghost px-5 py-2.5">
                  Como os créditos funcionam
                </Link>
              </div>
            </Reveal>
          </div>
          </div>
        </div>
      </section>

      <section className="fx-sep">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <Reveal>
            <SectionLabel>perguntas</SectionLabel>
            <H2>O que você vai querer saber.</H2>
          </Reveal>
          <div className="mt-10">
            <Faq
              items={[
                [
                  'De onde vêm os preços?',
                  <>Da Tabela FIPE oficial, consultada diretamente na fonte. Cada preço guarda o mês de referência e o código de autenticação da consulta.</>,
                ],
                [
                  'Quantos meses de histórico vocês têm?',
                  <>
                    A coleta começa pelo mês corrente e completa o histórico para trás, continuamente. <code className="mono">/v1/referencias</code> lista
                    os meses disponíveis; o andamento ao vivo está em <a href="/status" className="text-brand">/status</a>.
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
          </div>
        </div>
      </section>

      <section className="fx-sep relative isolate overflow-hidden">
        <HeroCanvas kind="highway" rgb="245,181,68" className="absolute inset-0 -z-10 h-full w-full opacity-70" />
        <div className="fx-vignette absolute inset-0 -z-10" />
        <div className="mx-auto flex max-w-page flex-col items-center gap-8 px-6 py-36 text-center">
          <Reveal>
            <h2 className="display mx-auto max-w-3xl text-[40px] sm:text-[60px]">
              Pare de copiar preço da FIPE <span className="fx-gradient-text">na mão.</span>
            </h2>
          </Reveal>
          <Reveal delay={120}>
            <Link href={user ? '/dashboard' : '/register'} className="btn-primary fx-btn-glow px-7 py-3.5 text-[15px]">
              {user ? 'Abrir o painel' : 'Criar conta e gerar minha chave'} <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      <footer className="fx-sep">
        <div className="mx-auto flex max-w-page flex-col items-center justify-between gap-3 px-6 py-8 text-[12.5px] text-ash sm:flex-row">
          <span className="flex items-center gap-2">
            <BrandMark size={15} />
            FIPE Data
            <span>· por codehall</span>
          </span>
          <div className="flex items-center gap-5">
            <Link href="/docs" className="hover:text-fog">
              Documentação
            </Link>
            <a href="/status" className="hover:text-fog">
              Cobertura
            </a>
            <a href="/api/v1/openapi.json" className="hover:text-fog">
              OpenAPI
            </a>
            <Link href="/login" className="hover:text-fog">
              Entrar
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
