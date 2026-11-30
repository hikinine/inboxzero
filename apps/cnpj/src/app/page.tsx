import Link from 'next/link';
import { ArrowRight, ChartColumn, Filter, Network, ScrollText, Search, ShieldAlert, Sparkles, Waypoints } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { Reveal } from '@/components/landing/Fx';
import { RevenueFlow } from '@/components/landing/Flow';
import { ApiShowcase, AuditLog, Faq, HeroMock } from '@/components/landing/Sections';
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

async function baseMeta(): Promise<{ totais: Record<string, number> | null; release: string | null }> {
  try {
    const m = await dataGet<any>('/api/meta');
    return { totais: m.totais ?? null, release: m.release ?? null };
  } catch {
    return { totais: null, release: null };
  }
}

const USE_CASES = [
  {
    icon: Sparkles,
    title: 'Enriquecimento',
    text: 'Mande um CNPJ, ou 100 de uma vez, e receba razão social, situação, porte, CNAE, endereço, telefones, e-mail, Simples/MEI e sócios.',
    code: 'POST /v1/empresas/lote',
  },
  {
    icon: Filter,
    title: 'Prospecção',
    text: 'Listas por região, atividade, porte, regime, idade, capital e presença de contato. A contagem é grátis: veja o tamanho antes de pagar.',
    code: 'GET /v1/prospeccao',
  },
  {
    icon: ShieldAlert,
    title: 'Compliance',
    text: 'Sanção vigente na CGU (CEIS, CNEP, CEPIM) e débitos na Dívida Ativa da União, por empresa ou como filtro das suas listas.',
    code: 'GET /v1/empresas/{cnpj}/compliance',
  },
  {
    icon: Network,
    title: 'Sócios e grupos',
    text: 'Busque sócios por nome, veja todas as empresas de uma pessoa e mapeie grupos econômicos pelas empresas relacionadas.',
    code: 'GET /v1/socios/empresas',
  },
  {
    icon: ScrollText,
    title: 'Auditoria',
    text: 'Cada requisição fica registrada com filtros, registros devolvidos, créditos, chave, IP e status, no painel e via API.',
    code: 'GET /v1/uso',
  },
];

const FILTERS = [
  'uf',
  'municipio',
  'cnae',
  'cnae_secundario',
  'divisao',
  'secao',
  'natureza_juridica',
  'porte',
  'situacao',
  'simples',
  'mei',
  'matriz',
  'abertura_de',
  'abertura_ate',
  'capital_min',
  'capital_max',
  'com_email',
  'com_telefone',
  'bairro',
  'cep',
  'sancoes',
  'divida_ativa',
  'divida_ativa_min',
  'q',
];

const EXPLORER = [
  [Search, 'Busca e export', 'Os mesmos filtros da API, com CSV de até 5.000 linhas.'],
  [Waypoints, 'Ficha e rede', 'Sócios, filiais, participações e o grafo de empresas ligadas.'],
  [ChartColumn, 'Análise', 'Aberturas e baixas por mês, mapa por UF, porte, regime e capital.'],
] as const;

const PRICING = [
  ['1 crédito', 'por empresa enriquecida (ficha ou lote)'],
  ['1 crédito', 'por lead devolvido na prospecção ou no CSV'],
  ['1 crédito', 'por busca de sócios ou empresas relacionadas'],
  ['Grátis', 'contagem, tabelas de códigos, saldo, auditoria e CNPJ não encontrado'],
];

export default async function LandingPage() {
  const [user, meta] = await Promise.all([getSessionUser(), baseMeta()]);
  const bonus = nf.format(SIGNUP_BONUS_CREDITS);
  const base = meta.release ? meta.release.replace('Dados abertos CNPJ ', '') : null;

  const stats: [string, number, string][] = [
    ['estabelecimentos', meta.totais?.estabelecimentos ?? 74373417, 'matrizes e filiais, de 1900 a hoje'],
    ['ativos', meta.totais?.ativos ?? 28654378, 'empresas em funcionamento'],
    ['vínculos de sócios', meta.totais?.socios ?? 28671796, 'pessoas e empresas no quadro societário'],
    ['optantes do Simples', meta.totais?.simples ?? 26333397, 'incluindo MEI'],
  ];
  const facts = ['20 mil sanções da CGU', 'R$ 5,26 tri em dívida ativa', '5.570 municípios', '1.358 CNAEs', `${FILTERS.length} filtros combináveis`];

  return (
    <main className="lp min-h-screen overflow-x-clip">
      <noscript>
        <style>
          {
            '.lp-reveal,.lp-row{opacity:1!important;transform:none!important;filter:none!important}.lp-flow-scene{opacity:1!important}.lp-flow-track{height:auto!important}.lp-flow-sticky{position:static!important;height:auto!important;padding-block:80px!important}'
          }
        </style>
      </noscript>

      {/* Nav */}
      <header className="lp-nav sticky top-0 z-40">
        <div className={`${WRAP} flex h-14 items-center justify-between`}>
          <Link href="/" className="flex items-center gap-2 text-[14px] text-white" style={{ fontWeight: 510 }}>
            <BrandMark size={20} />
            CNPJ Data
          </Link>
          <nav className="flex items-center gap-0.5">
            <a href="#recursos" className="lp-navlink hidden md:inline">
              Recursos
            </a>
            <a href="#preco" className="lp-navlink hidden md:inline">
              Preço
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
              <span className="truncate">{base ? `Receita Federal · base de ${base}` : 'Receita Federal · atualizado todo mês'}</span>
            </span>
          </Reveal>
          <Reveal delay={60}>
            <h1 className="lp-h1 mt-6 max-w-4xl">Toda empresa do Brasil, numa API.</h1>
          </Reveal>
          <Reveal delay={120}>
            <p className="lp-lead mt-6 max-w-xl sm:text-[17px]">
              Enriqueça um CNPJ, monte listas de leads por região, atividade e porte e cheque sanções e dívida ativa. Dados abertos da
              Receita Federal, com auditoria de cada consulta.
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
              <HeroMock />
            </div>
            <div className="lp-stage-fade" />
          </div>
        </div>
      </section>

      {/* Da busca à receita */}
      <RevenueFlow />

      {/* A base */}
      <section className="lp-section">
        <div className={`${WRAP} py-20 sm:py-28`}>
          <SectionHead
            label="A base"
            title={
              <>
                O cadastro inteiro, <span className="dim">não uma amostra.</span>
              </>
            }
          >
            Cada edição mensal da Receita é carregada inteira e reindexada. A troca é atômica: a base antiga atende até a nova estar
            pronta.
          </SectionHead>
          <div className="lp-grid mt-12 grid grid-cols-2 lg:grid-cols-4">
            {stats.map(([label, n, sub], i) => (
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
              {facts.map((f) => (
                <span key={f}>{f}</span>
              ))}
            </div>
            <p className="mono mt-4 text-[11.5px] text-ash">
              fonte: dados abertos do CNPJ, Receita Federal{base ? ` · base de ${base}` : ''} · atualizado todo mês
            </p>
          </Reveal>
        </div>
      </section>

      {/* Recursos */}
      <section id="recursos" className="lp-section scroll-mt-14">
        <div className={`${WRAP} py-20 sm:py-28`}>
          <SectionHead
            label="Recursos"
            title={
              <>
                Cinco jeitos de usar <span className="dim">a mesma base.</span>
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
            <Link href="/docs" className="lp-cell lp-arrow flex flex-col p-6 sm:p-7">
              <span className="text-[15px] text-white" style={{ fontWeight: 510 }}>
                Todas as rotas
              </span>
              <span className="mt-2 text-[14px] leading-relaxed text-fog">Parâmetros, exemplos de resposta e custo de cada chamada.</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[13px] text-mist">
                Abrir a documentação <ArrowRight size={14} strokeWidth={1.5} />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Prospecção */}
      <section className="lp-section">
        <div className={`${WRAP} grid items-center gap-x-16 gap-y-12 py-20 sm:py-28 lg:grid-cols-2`}>
          <Reveal>
            <div className="lp-label">Prospecção</div>
            <h2 className="lp-h2 mt-5">Filtre como você pensa no seu cliente ideal.</h2>
            <p className="lp-lead mt-5 max-w-md">
              “Clínicas abertas há menos de 2 anos, no Simples, com e-mail, em Recife.” É uma chamada só. A contagem é grátis: você
              sabe o tamanho da lista antes de gastar um crédito.
            </p>
            <Bullets
              items={[
                'Busca por nome com índice trigram: “padaria pão” acha “PANIFICADORA PÃO DE OURO”',
                'CNAE principal ou secundário, por subclasse, divisão ou seção',
                'Paginação até 10.000 por filtro e export CSV pelo explorador',
                '1 crédito por lead devolvido. Contagem e tabelas de códigos não cobram',
              ]}
            />
          </Reveal>
          <Reveal delay={100} className="min-w-0">
            <div className="lp-panel p-5 sm:p-6">
              <div className="text-[12px] text-ash">{FILTERS.length} filtros combináveis</div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <span
                    key={f}
                    className="mono rounded-md border border-white/[0.08] px-2 py-1 text-[12px] text-fog transition-colors hover:border-white/20 hover:text-white"
                  >
                    {f}
                  </span>
                ))}
              </div>
              <div className="mono lp-req mt-5">
                <span className="lp-method">GET</span>
                /v1/prospeccao/contagem
                {[
                  ['uf', 'PE'],
                  ['municipio', '2531'],
                  ['divisao', '86'],
                  ['simples', 'true'],
                  ['abertura_de', '2024-12-01'],
                  ['com_email', 'true'],
                ].map(([k, v], i) => (
                  <span key={k} className="lp-tok" style={{ animation: 'none' }}>
                    <span className="text-ash">{i ? '&' : '?'}</span>
                    <b>{k}</b>={v}
                  </span>
                ))}
              </div>
              <div className="mono mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-mist">
                <span>{'{ "total": 2253, "total_e_minimo": false }'}</span>
                <span className="text-ash">0 créditos</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Para devs */}
      <section className="lp-section">
        <div className={`${WRAP} grid items-center gap-x-16 gap-y-12 py-20 sm:py-28 lg:grid-cols-2`}>
          <Reveal>
            <div className="lp-label">Para devs</div>
            <h2 className="lp-h2 mt-5">REST, JSON e OpenAPI. Nada de scraping.</h2>
            <p className="lp-lead mt-5 max-w-md">
              Chave Bearer, campos estáveis em português, erros com código e request id, saldo e limite nos headers de toda resposta.
              Importe o OpenAPI no Postman ou gere o client na sua linguagem.
            </p>
            <Bullets
              items={[
                'Lote de até 100 CNPJs por chamada, com status por item',
                'Telefones em E.164, e-mail normalizado, CNPJ com DV validado',
                'X-Credits-Remaining e X-RateLimit-* em toda resposta',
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
            <h2 className="lp-h2 mt-5">Quem consultou o quê, quando e quanto custou.</h2>
            <p className="lp-lead mt-5 max-w-md">
              Toda requisição vira uma linha: chave, rota, filtros, registros devolvidos, créditos, status, duração e IP. Os créditos
              têm livro-razão com saldo após cada operação, e logins e chaves entram na trilha de eventos. Tudo no painel e em{' '}
              <span className="mono text-[13px] text-mist">GET /v1/uso</span>.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Explorador */}
      <section className="lp-section">
        <div className={`${WRAP} py-20 sm:py-28`}>
          <SectionHead
            label="Sem código"
            title={
              <>
                Um explorador <span className="dim">para quem não quer programar.</span>
              </>
            }
          >
            Busque, filtre e exporte em CSV pelo navegador. Abra a ficha de qualquer empresa, navegue pela rede societária em grafo e
            analise setores e regiões com painéis prontos.
          </SectionHead>
          <div className="lp-grid mt-12 grid sm:grid-cols-3">
            {EXPLORER.map(([Icon, t, d], i) => (
              <div key={t} className="lp-cell lp-cell-hover p-6 sm:p-7">
                <Reveal delay={i * 70}>
                  <Icon size={20} strokeWidth={1.5} className="lp-icon" />
                  <div className="mt-5 text-[15px] text-white" style={{ fontWeight: 510 }}>
                    {t}
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-fog">{d}</p>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Preço */}
      <section id="preco" className="lp-section scroll-mt-14">
        <div className={`${WRAP} py-20 sm:py-28`}>
          <SectionHead
            label="Preço"
            title={
              <>
                Créditos simples. <span className="dim">Sem assinatura.</span>
              </>
            }
          >
            Ao criar a conta você ganha {bonus} créditos, sem cartão. Você só paga pelo que a API devolve.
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
                  'De onde vêm os dados?',
                  <>
                    Do cadastro público do CNPJ que a Receita Federal publica como dados abertos. Baixamos cada nova edição, carregamos
                    os ~225 milhões de registros e reindexamos. A data da base em uso aparece no painel e no rodapé.
                  </>,
                ],
                [
                  'Com que frequência atualiza?',
                  <>Todo mês, quando a Receita publica uma nova edição. A troca é atômica: a base antiga atende até a nova estar pronta.</>,
                ],
                [
                  'Vocês têm o CPF completo dos sócios?',
                  <>
                    Não. A própria Receita publica o CPF mascarado (só os 6 dígitos do meio, por causa da LGPD). Entregamos exatamente
                    isso, junto com nome, qualificação, faixa etária e data de entrada.
                  </>,
                ],
                [
                  'Posso usar para prospecção?',
                  <>
                    Os dados são públicos, mas o contato com titulares segue a LGPD: tenha base legal (legítimo interesse em B2B, por
                    exemplo), ofereça opt-out e não envie spam. A auditoria ajuda a comprovar o que você consultou e quando.
                  </>,
                ],
                [
                  'O que acontece quando os créditos acabam?',
                  <>
                    As rotas pagas respondem 402 com o saldo. Contagem, referências, saldo e auditoria continuam funcionando. Uma
                    prospecção nunca devolve mais registros do que o saldo cobre.
                  </>,
                ],
                ['Tem limite de uso?', <>120 requisições por minuto por chave, até 100 registros por página e 100 CNPJs por lote.</>],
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
              Sua próxima lista de clientes está a uma chamada.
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
            <span className="text-fog">CNPJ Data</span>
            <span>· por codehall</span>
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/docs" className="transition-colors hover:text-white">
              Documentação
            </Link>
            <a href="/api/v1/openapi.json" className="transition-colors hover:text-white">
              OpenAPI
            </a>
            <Link href={user ? '/dashboard' : '/login'} className="transition-colors hover:text-white">
              {user ? 'Painel' : 'Entrar'}
            </Link>
            <span className="mono text-[11.5px]">{base ? `base de ${base}` : 'dados abertos RFB'}</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
