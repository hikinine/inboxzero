import Link from 'next/link';
import { ArrowRight, Building2, Filter, Network, ScrollText, ShieldAlert, Sparkles, Zap } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { ApiShowcase, AuditLog, BaseNumbers, Faq, HeroConsole, Reveal } from '@/components/landing/Sections';
import { getSessionUser } from '@/lib/auth';
import { dataGet } from '@/lib/data';
import { SIGNUP_BONUS_CREDITS } from '@/lib/env';

export const dynamic = 'force-dynamic';

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="mono mb-3 text-[11px] uppercase tracking-widest text-ash">{children}</div>;
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="display text-[32px] sm:text-[40px]">{children}</h2>;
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
    text: 'Mande um CNPJ (ou 100 de uma vez) e receba razão social, situação, porte, CNAE com hierarquia, endereço, telefones, e-mail, Simples/MEI e sócios.',
    code: 'POST /v1/empresas/lote',
  },
  {
    icon: Filter,
    title: 'Prospecção',
    text: 'Monte listas por região, atividade, porte, regime, idade, capital e presença de contato. Conte de graça antes de comprar os leads.',
    code: 'GET /v1/prospeccao',
  },
  {
    icon: ShieldAlert,
    title: 'Compliance',
    text: 'Saiba se a empresa tem sanção vigente na CGU (CEIS, CNEP, CEPIM) ou débitos na Dívida Ativa da União, e tire as duas coisas das suas listas.',
    code: 'GET /v1/empresas/{cnpj}/compliance',
  },
  {
    icon: Network,
    title: 'Sócios e grupos',
    text: 'Encontre sócios por nome, veja todas as empresas de uma pessoa e mapeie grupos econômicos pelas empresas relacionadas.',
    code: 'GET /v1/socios/empresas',
  },
  {
    icon: ScrollText,
    title: 'Auditoria',
    text: 'Cada requisição fica registrada com filtros, registros devolvidos, créditos, chave, IP e status — no painel e via API.',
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

export default async function LandingPage() {
  const [user, meta] = await Promise.all([getSessionUser(), baseMeta()]);

  return (
    <main className="min-h-screen">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-graphite/70 bg-void/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-page items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 text-[15px] text-white" style={{ fontWeight: 510 }}>
            <BrandMark size={20} />
            CNPJ Data
          </Link>
          <nav className="flex items-center gap-1 text-[13px]">
            <a href="#recursos" className="hidden rounded-md px-3 py-1.5 text-mist hover:bg-white/5 sm:inline">
              Recursos
            </a>
            <a href="#preco" className="hidden rounded-md px-3 py-1.5 text-mist hover:bg-white/5 sm:inline">
              Preço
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

      {/* Hero */}
      <section className="ec-floor">
        <div className="mx-auto max-w-page px-6 pb-20 pt-20 text-center sm:pt-24">
          <Reveal>
            <span className="badge mx-auto inline-flex items-center gap-1.5 bg-white/5 !px-2.5 text-fog">
              <Zap size={12} className="text-brand" /> Dados oficiais da Receita Federal, atualizados todo mês
            </span>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="display mx-auto mt-5 max-w-3xl text-[44px] sm:text-[64px]">Toda empresa do Brasil, numa API.</h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-relaxed text-fog">
              Enriqueça seu CRM com um CNPJ e gere listas de leads qualificados por região, atividade, porte e contato — com
              sócios, Simples/MEI e auditoria de cada consulta.
            </p>
          </Reveal>
          <Reveal delay={220}>
            <div className="mt-8 flex items-center justify-center gap-3">
              <Link href={user ? '/dashboard' : '/register'} className="btn-primary px-6 py-2.5">
                {user ? 'Abrir o painel' : `Começar com ${SIGNUP_BONUS_CREDITS.toLocaleString('pt-BR')} créditos grátis`}{' '}
                <ArrowRight size={15} />
              </Link>
              <Link href="/docs" className="btn-ghost px-5 py-2.5">
                Ver a documentação
              </Link>
            </div>
          </Reveal>
          <Reveal delay={300} className="mt-14">
            <HeroConsole />
          </Reveal>
        </div>
      </section>

      {/* Números */}
      <section className="hairline-t">
        <div className="mx-auto max-w-page px-6 py-20">
          <Reveal>
            <SectionLabel>a base</SectionLabel>
            <H2>O cadastro inteiro, não uma amostra.</H2>
          </Reveal>
          <div className="mt-10">
            <BaseNumbers totais={meta.totais} release={meta.release} />
          </div>
        </div>
      </section>

      {/* Casos de uso */}
      <section id="recursos" className="hairline-t">
        <div className="mx-auto max-w-page px-6 py-24">
          <Reveal>
            <SectionLabel>o que dá pra fazer</SectionLabel>
            <H2>Cinco jeitos de usar a mesma base.</H2>
          </Reveal>
          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {USE_CASES.map((u, i) => (
              <Reveal key={u.title} delay={i * 70} className={i === USE_CASES.length - 1 ? 'sm:col-span-2' : ''}>
                <div className="card h-full p-6">
                  <u.icon size={18} className="text-brand" />
                  <h3 className="mt-4 text-[17px] text-white" style={{ fontWeight: 510 }}>
                    {u.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-fog">{u.text}</p>
                  <div className="mono mt-4 text-[12px] text-ash">{u.code}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Filtros */}
      <section className="hairline-t">
        <div className="mx-auto grid max-w-page items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <Reveal>
            <SectionLabel>prospecção</SectionLabel>
            <H2>Filtre como você pensa no seu cliente ideal.</H2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fog">
              “Clínicas abertas há menos de 2 anos, no Simples, com e-mail, em Recife.” Vira uma chamada só. A contagem é grátis: você
              sabe o tamanho da lista antes de gastar um crédito.
            </p>
            <ul className="mt-6 space-y-2.5 text-[14px] text-mist">
              {[
                'Busca por nome com índice trigram: “padaria pão” acha “PANIFICADORA PÃO DE OURO”',
                'CNAE principal ou secundário, por subclasse, divisão ou seção',
                'Paginação até 10.000 por filtro e export CSV pelo explorador',
                '1 crédito por lead devolvido. Contagem e tabelas de códigos não cobram',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <div className="card p-5">
              <div className="mono mb-3 text-[11px] uppercase tracking-wider text-ash">21 filtros combináveis</div>
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <span key={f} className="mono rounded-md border border-graphite bg-white/[0.02] px-2 py-1 text-[12px] text-mist">
                    {f}
                  </span>
                ))}
              </div>
              <div className="mt-5 rounded-lg border border-graphite bg-void p-4">
                <div className="mono text-[12px] leading-relaxed text-fog">
                  <span className="text-ash">GET</span> /v1/prospeccao/contagem?
                  <span className="text-brand">uf</span>=PE&amp;<span className="text-brand">municipio</span>=2531&amp;
                  <span className="text-brand">divisao</span>=86&amp;<span className="text-brand">simples</span>=true&amp;
                  <span className="text-brand">abertura_de</span>=2024-12-01&amp;<span className="text-brand">com_email</span>=true
                </div>
                <div className="mono mt-3 text-[12px] text-mist">
                  {'{ "total": 2253, "total_e_minimo": false }'} <span className="text-ash">· 0 créditos</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* API */}
      <section className="hairline-t">
        <div className="mx-auto grid max-w-page items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <Reveal>
            <SectionLabel>para devs</SectionLabel>
            <H2>REST, JSON e OpenAPI. Nada de scraping.</H2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fog">
              Chave Bearer, respostas com campos estáveis em português, erros com código e request id, headers de saldo e de limite
              em toda resposta. Importe o OpenAPI no Postman ou gere o client na sua linguagem.
            </p>
            <ul className="mt-6 space-y-2.5 text-[14px] text-mist">
              {[
                'Lote de até 100 CNPJs por chamada, com status por item',
                'Telefones em E.164, e-mail normalizado, CNPJ com DV validado',
                'X-Credits-Remaining e X-RateLimit-* em toda resposta',
                '120 requisições/minuto por chave',
              ].map((t) => (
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

      {/* Auditoria */}
      <section className="hairline-t">
        <div className="mx-auto grid max-w-page items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <AuditLog />
          </div>
          <Reveal className="order-1 lg:order-2">
            <SectionLabel>auditável por padrão</SectionLabel>
            <H2>Quem consultou o quê, quando e quanto custou.</H2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fog">
              Toda requisição vira uma linha: chave, rota, filtros, registros devolvidos, créditos, status, duração e IP. Os créditos
              têm livro-razão com saldo após cada operação. Logins e chaves entram na trilha de eventos. Tudo consultável no painel e
              em <span className="mono text-[13px] text-mist">GET /v1/uso</span>.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Explorador */}
      <section className="hairline-t">
        <div className="mx-auto max-w-page px-6 py-24">
          <Reveal>
            <SectionLabel>sem código</SectionLabel>
            <H2>Um explorador para quem não quer programar.</H2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-fog">
              Busque, filtre e exporte em CSV pelo navegador. Abra a ficha de qualquer empresa com sócios, filiais e participações,
              navegue pela rede societária em grafo e analise setores e regiões com painéis prontos.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              ['Busca e export', 'Os mesmos filtros da API, com CSV de até 5.000 linhas.'],
              ['Ficha e rede', 'Sócios, filiais, participações e o grafo de empresas ligadas.'],
              ['Análise', 'Aberturas e baixas por mês, mapa por UF, porte, regime e capital.'],
            ].map(([t, d], i) => (
              <Reveal key={t} delay={i * 70}>
                <div className="card h-full p-5">
                  <Building2 size={16} className="text-brand" />
                  <div className="mt-3 text-[15px] text-white" style={{ fontWeight: 510 }}>
                    {t}
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-fog">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Preço */}
      <section id="preco" className="hairline-t">
        <div className="mx-auto max-w-page px-6 py-24">
          <div className="card mx-auto max-w-3xl p-8 sm:p-10" style={{ boxShadow: 'var(--shadow-xl)' }}>
            <Reveal>
              <SectionLabel>preço</SectionLabel>
              <h3 className="display text-[30px]">Créditos simples. Sem assinatura.</h3>
              <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-fog">
                Ao criar a conta você ganha {SIGNUP_BONUS_CREDITS.toLocaleString('pt-BR')} créditos, sem cartão.
              </p>
              <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-graphite bg-graphite sm:grid-cols-2">
                {[
                  ['1 crédito', 'por empresa enriquecida (ficha ou lote)'],
                  ['1 crédito', 'por lead devolvido na prospecção ou no CSV'],
                  ['1 crédito', 'por busca de sócios ou empresas relacionadas'],
                  ['grátis', 'contagem, tabelas de códigos, saldo, auditoria, CNPJ não encontrado'],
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
                <Link href="/register" className="btn-primary px-6 py-2.5">
                  Criar conta grátis
                </Link>
                <Link href="/docs#creditos" className="btn-ghost px-5 py-2.5">
                  Como os créditos funcionam
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="hairline-t">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <Reveal>
            <SectionLabel>perguntas</SectionLabel>
            <H2>O que você vai querer saber.</H2>
          </Reveal>
          <div className="mt-10">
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
                [
                  'Tem limite de uso?',
                  <>120 requisições por minuto por chave, até 100 registros por página e 100 CNPJs por lote.</>,
                ],
              ]}
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="hairline-t ec-floor">
        <div className="mx-auto flex max-w-page flex-col items-center gap-7 px-6 py-28 text-center">
          <Reveal>
            <h2 className="display mx-auto max-w-2xl text-[36px] sm:text-[48px]">Sua próxima lista de clientes está a uma chamada.</h2>
          </Reveal>
          <Reveal delay={120}>
            <Link href={user ? '/dashboard' : '/register'} className="btn-primary px-7 py-3 text-[15px]">
              {user ? 'Abrir o painel' : 'Criar conta e gerar minha chave'} <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      <footer className="hairline-t">
        <div className="mx-auto flex max-w-page flex-col items-center justify-between gap-3 px-6 py-8 text-[12.5px] text-ash sm:flex-row">
          <span className="flex items-center gap-2">
            <BrandMark size={15} />
            CNPJ Data
            <span>· por codehall</span>
          </span>
          <div className="flex items-center gap-5">
            <Link href="/docs" className="hover:text-fog">
              Documentação
            </Link>
            <a href="/api/v1/openapi.json" className="hover:text-fog">
              OpenAPI
            </a>
            <Link href="/login" className="hover:text-fog">
              Entrar
            </Link>
            <span className="mono text-[11px]">{meta.release ? meta.release.replace('Dados abertos CNPJ ', 'base ') : 'dados abertos RFB'}</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
