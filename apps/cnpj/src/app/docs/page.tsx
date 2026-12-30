import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { CopyButton } from '@/components/CopyButton';
import { getSessionUser } from '@/lib/auth';
import { MAX_BATCH, MAX_CURSOR_PAGE_SIZE, MAX_EXCLUDED, MAX_PAGE_SIZE, RATE_LIMIT_PER_MIN, SIGNUP_BONUS_CREDITS } from '@/lib/env';
import { BASE_URL, ENDPOINTS, ERRORS, type Endpoint } from '@/lib/openapi';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Documentação da API · CNPJ Data' };

function Code({ children, lang }: { children: string; lang?: string }) {
  return (
    <div className="relative mt-3 overflow-hidden rounded-lg border border-graphite bg-void">
      <div className="flex items-center justify-between border-b border-graphite px-3 py-1.5">
        <span className="mono text-[11px] text-ash">{lang ?? 'bash'}</span>
        <CopyButton value={children} className="rounded px-1.5 py-0.5 text-[11px] text-ash hover:bg-white/5 hover:text-mist inline-flex items-center gap-1" />
      </div>
      <pre className="mono overflow-x-auto p-3 text-[12px] leading-relaxed text-mist">{children}</pre>
    </div>
  );
}

function C({ children }: { children: React.ReactNode }) {
  return <code className="mono rounded bg-white/[0.06] px-1 py-px text-[12.5px] text-mist">{children}</code>;
}

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="display scroll-mt-20 pt-14 text-[26px]">
      <a href={`#${id}`}>{children}</a>
    </h2>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-[14.5px] leading-relaxed text-fog">{children}</p>;
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-graphite">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b border-graphite text-left text-[11px] uppercase tracking-wider text-ash">
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-graphite/60 align-top last:border-0">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-2 text-fog">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MethodBadge({ m }: { m: string }) {
  return (
    <span className={`mono rounded px-1.5 py-0.5 text-[11px] ${m === 'GET' ? 'bg-pulse/15 text-pulse' : 'bg-brand/15 text-brand'}`}>{m}</span>
  );
}

function EndpointDoc({ ep }: { ep: Endpoint }) {
  return (
    <section id={ep.id} className="scroll-mt-20 border-t border-graphite pt-10 first:border-0">
      <div className="flex flex-wrap items-center gap-2">
        <MethodBadge m={ep.method} />
        <span className="mono text-[14px] text-white">/v1{ep.path}</span>
        <span className="badge ml-auto bg-white/5 text-fog">{ep.cost}</span>
      </div>
      <h3 className="mt-3 text-[18px] text-white" style={{ fontWeight: 510 }}>
        {ep.title}
      </h3>
      <P>{ep.desc}</P>
      {ep.params.length > 0 && (
        <Table
          head={['parâmetro', 'onde', 'tipo', 'descrição']}
          rows={ep.params.map((p) => [
            <span key="n" className="mono text-mist">
              {p.name}
              {p.required ? <span className="text-coral">*</span> : null}
            </span>,
            p.in,
            <span key="t" className="mono text-[12px]">
              {p.type}
            </span>,
            <>
              {p.desc}
              {p.example ? (
                <span className="mono ml-1 text-[12px] text-ash">ex.: {p.example}</span>
              ) : null}
            </>,
          ])}
        />
      )}
      <Code>{ep.curl}</Code>
      <Code lang="200 · application/json">{JSON.stringify(ep.response, null, 2)}</Code>
    </section>
  );
}

const NAV: [string, string][] = [
  ['inicio', 'Início rápido'],
  ['autenticacao', 'Autenticação'],
  ['creditos', 'Créditos'],
  ['limites', 'Limites e headers'],
  ['erros', 'Erros'],
  ['filtros', 'Filtros de prospecção'],
  ['varredura', 'Varredura e exclusões'],
  ['campos', 'Campos e códigos'],
  ['compliance-fontes', 'Sanções e Dívida Ativa'],
  ['receitas', 'Receitas'],
  ['auditoria', 'Auditoria'],
];

const GROUPS = ['Enriquecimento', 'Compliance', 'Prospecção', 'Sócios', 'Referências', 'Conta e auditoria'] as const;

const RECIPE_PY = `import os, time, csv, requests

API = "https://cnpj.codehall.io/api/v1"
H = {"Authorization": f"Bearer {os.environ['CNPJ_API_KEY']}"}
filtros = {"uf": "BA", "municipio": "3849", "divisao": "56",
           "abertura_de": "2025-01-01", "com_telefone": "true"}

# 1. dimensiona a lista (grátis)
total = requests.get(f"{API}/prospeccao/contagem", headers=H, params=filtros).json()["total"]
print("leads:", total)

# 2. varre o segmento inteiro por cursor (1 crédito por lead inédito, até 1.000 por página)
with open("leads.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["cnpj", "razao_social", "celular", "email", "socios", "bairro"])
    cursor = "*"
    while cursor:
        r = requests.post(f"{API}/prospeccao", headers=H,
                          json={**filtros, "cursor": cursor, "por_pagina": 1000,
                                "com_celular": True, "email_proprio": True, "incluir": ["socios"]})
        if r.status_code == 429:
            time.sleep(int(r.headers.get("Retry-After", 5))); continue
        r.raise_for_status()
        body = r.json()
        for l in body["resultados"]:
            w.writerow([l["cnpj"], l["razao_social"], l["contato"]["celular"], l["contato"]["email"],
                        "; ".join(s["nome"] for s in l["socios"]), l["endereco"]["bairro"]])
        print("restam", r.headers["X-Credits-Remaining"], "créditos")
        cursor = body["proximo_cursor"]   # guarde para retomar de onde parou; None = acabou`;

const RECIPE_JS = `// Enriquecer os CNPJs de um CRM em lotes de 100
const API = "https://cnpj.codehall.io/api/v1";
const headers = {
  Authorization: \`Bearer \${process.env.CNPJ_API_KEY}\`,
  "Content-Type": "application/json",
};

async function enriquecer(cnpjs) {
  const out = [];
  for (let i = 0; i < cnpjs.length; i += 100) {
    const res = await fetch(\`\${API}/empresas/lote\`, {
      method: "POST",
      headers,
      body: JSON.stringify({ cnpjs: cnpjs.slice(i, i + 100) }),
    });
    if (res.status === 402) throw new Error("sem créditos");
    const { resultados } = await res.json();
    out.push(...resultados.filter((r) => r.status === "encontrado").map((r) => r.empresa));
  }
  return out;
}`;

export default async function DocsPage() {
  const user = await getSessionUser();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-graphite/70 bg-void/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-page items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 text-[15px] text-white" style={{ fontWeight: 510 }}>
            <BrandMark size={19} /> CNPJ Data <span className="text-ash">/ docs</span>
          </Link>
          <div className="flex items-center gap-2 text-[13px]">
            <a href="/api/v1/openapi.json" className="mono rounded-md px-3 py-1.5 text-fog hover:bg-white/5">
              openapi.json
            </a>
            <Link href={user ? '/dashboard' : '/register'} className="btn-pill">
              {user ? 'Painel' : 'Criar conta'}
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-page gap-10 px-6">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto py-8 lg:block">
          <div className="mono mb-2 text-[11px] uppercase tracking-wider text-ash">Guia</div>
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="block rounded px-2 py-1 text-[13px] text-fog hover:bg-white/[0.03] hover:text-mist">
              {label}
            </a>
          ))}
          {GROUPS.map((g) => (
            <div key={g} className="mt-5">
              <div className="mono mb-2 text-[11px] uppercase tracking-wider text-ash">{g}</div>
              {ENDPOINTS.filter((e) => e.group === g).map((e) => (
                <a key={e.id} href={`#${e.id}`} className="flex items-center gap-2 rounded px-2 py-1 text-[12.5px] text-fog hover:bg-white/[0.03] hover:text-mist">
                  <span className={`mono w-8 text-[10px] ${e.method === 'GET' ? 'text-pulse' : 'text-brand'}`}>{e.method}</span>
                  <span className="mono truncate">{e.path}</span>
                </a>
              ))}
            </div>
          ))}
        </aside>

        <main className="min-w-0 max-w-3xl flex-1 pb-32 pt-10">
          <div className="mono text-[11px] uppercase tracking-widest text-ash">API v1</div>
          <h1 className="display mt-3 text-[40px]">Documentação</h1>
          <P>
            A CNPJ Data API entrega o cadastro público de todas as empresas brasileiras (dados abertos do CNPJ da Receita Federal,
            atualizados todo mês) para dois trabalhos: <b className="text-mist">enriquecer</b> CNPJs que você já tem e{' '}
            <b className="text-mist">prospectar</b> empresas novas por filtros. Tudo em JSON, autenticado por chave, cobrado em créditos
            e registrado na sua trilha de auditoria.
          </P>
          <P>
            URL base: <C>{BASE_URL}</C>. Especificação OpenAPI 3.1 em <a className="text-brand" href="/api/v1/openapi.json">/api/v1/openapi.json</a>{' '}
            (importe no Postman, Insomnia ou gere um client).
          </P>

          <H2 id="inicio">Início rápido</H2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[14.5px] text-fog">
            <li>
              <Link href="/register" className="text-brand">
                Crie uma conta
              </Link>{' '}
              e ganhe {SIGNUP_BONUS_CREDITS.toLocaleString('pt-BR')} créditos.
            </li>
            <li>
              No <Link href="/dashboard" className="text-brand">painel</Link>, gere uma API key. Ela aparece uma única vez: guarde num cofre
              ou variável de ambiente.
            </li>
            <li>Faça a primeira chamada:</li>
          </ol>
          <Code>{`export CNPJ_API_KEY="cnpj_…"
curl ${BASE_URL}/empresas/47960950000121 -H "Authorization: Bearer $CNPJ_API_KEY"`}</Code>

          <H2 id="autenticacao">Autenticação</H2>
          <P>
            Envie a chave no header <C>Authorization: Bearer cnpj_…</C> (ou <C>x-api-key: cnpj_…</C>). Guardamos só o hash SHA-256 da
            chave: se perder, gere outra e revogue a antiga no painel. Cada chave tem nome, data de criação e último uso, e aparece na
            auditoria, então crie uma por integração (ex.: “Produção”, “Sync CRM”, “Planilha do comercial”). A API aceita CORS, mas
            não exponha a chave em front-end público.
          </P>

          <H2 id="creditos">Créditos</H2>
          <P>O saldo é da conta e vale para todas as chaves e para o explorador web.</P>
          <Table
            head={['operação', 'custo']}
            rows={[
              ['Ficha de empresa (GET /empresas/{cnpj})', '1 crédito se encontrar; 0 se 404'],
              ['Lote (POST /empresas/lote)', '1 crédito por CNPJ encontrado'],
              ['Prospecção e similares', '1 crédito por lead inédito para a conta; lead que você já recebeu volta de graça'],
              ['Sócios, empresas do sócio, relacionadas', '1 crédito por chamada'],
              ['Export CSV no explorador', '1 crédito por linha (até 5.000)'],
              ['Contagem, agrupamento, referências, /me, /uso, navegar no explorador', 'grátis'],
              ['Erros (4xx/5xx)', 'grátis'],
            ]}
          />
          <P>
            A prospecção e o lote nunca cobram além do saldo: sem créditos para a página inteira, ela vem menor; num lote, os CNPJs
            excedentes voltam com <C>sem_creditos</C>. Com saldo zero, as rotas pagas respondem <C>402</C>. Cada débito entra no
            livro-razão com o saldo resultante e o <C>request_id</C> que o gerou.
          </P>

          <H2 id="limites">Limites e headers</H2>
          <Table
            head={['limite', 'valor']}
            rows={[
              ['Requisições por chave', `${RATE_LIMIT_PER_MIN} por minuto`],
              ['Registros por página (prospecção)', `até ${MAX_PAGE_SIZE}; até ${MAX_CURSOR_PAGE_SIZE} com cursor`],
              ['Profundidade da paginação', 'por número: até o registro 10.000; por cursor: sem teto'],
              ['CNPJs em excluir_cnpjs', `até ${MAX_EXCLUDED} por requisição`],
              ['CNPJs por lote', `até ${MAX_BATCH}`],
              ['Tempo máximo de consulta', '~45 s (depois disso, 504 timeout)'],
            ]}
          />
          <P>Toda resposta traz:</P>
          <Table
            head={['header', 'significado']}
            rows={[
              [<C key="1">X-Request-Id</C>, 'Id da requisição na sua auditoria (informe em caso de suporte).'],
              [<C key="2">X-Credits-Used</C>, 'Créditos debitados por esta chamada.'],
              [<C key="3">X-Credits-Remaining</C>, 'Saldo após a chamada.'],
              [<C key="4">X-RateLimit-Limit / -Remaining / -Reset</C>, 'Janela de 1 minuto; Reset em epoch (s).'],
              [<C key="5">Retry-After</C>, 'Só no 429: segundos até poder tentar de novo.'],
            ]}
          />

          <H2 id="erros">Erros</H2>
          <P>Erros têm sempre o mesmo formato, com um código estável para você tratar no código:</P>
          <Code lang="json">{`{
  "error": {
    "code": "insufficient_credits",
    "message": "Créditos insuficientes.",
    "request_id": "req_3kq9…",
    "credits": 0,
    "required": 1
  }
}`}</Code>
          <Table head={['status', 'code', 'quando']} rows={ERRORS.map(([s, c, d]) => [<span key="s" className="mono">{s}</span>, <span key="c" className="mono text-[12px] text-mist">{c}</span>, d])} />

          <H2 id="filtros">Filtros de prospecção</H2>
          <P>
            Valem para <C>/prospeccao</C>, <C>/prospeccao/contagem</C> e <C>/prospeccao/agregado</C>, por query string (listas separadas por vírgula) ou no corpo JSON
            de um POST (listas como arrays). Todos se combinam com E; dentro de uma lista, OU. Sem <C>situacao</C>, só ATIVA. É
            preciso informar <C>q</C> ou pelo menos um filtro.
          </P>
          <Code lang="json · POST /v1/prospeccao">{`{
  "uf": ["SP", "RJ"],
  "divisao": ["62"],
  "porte": ["MICRO_EMPRESA", "EMPRESA_PEQUENO_PORTE"],
  "abertura_de": "2024-01-01",
  "com_email": true,
  "ordem": "abertura_desc",
  "por_pagina": 100
}`}</Code>
          <P>
            Dica: descubra códigos em <C>/referencias/municipios?q=recife</C>, <C>/referencias/cnaes?q=padaria</C> e{' '}
            <C>/referencias/naturezas?q=limitada</C>. A busca por nome (<C>q</C>) exige todas as palavras, ignora acentos e casa partes
            de palavras.
          </P>

          <H2 id="varredura">Varredura, exclusões e leads já entregues</H2>
          <P>
            Para alimentar outro sistema, use o modo cursor: envie <C>cursor=*</C> e repita com o <C>proximo_cursor</C> de cada
            resposta, sem mudar os filtros, até ele vir <C>null</C>. Não há teto de registros e cada página traz até{' '}
            {MAX_CURSOR_PAGE_SIZE} leads. A varredura segue a ordem interna da base (UF, município, atividade), por isso não aceita{' '}
            <C>ordem</C>; vale para empresas ativas e não combina com <C>bairro</C>, <C>cnae_secundario</C> e{' '}
            <C>situacao_desde/ate</C>. O campo <C>base</C> é o mês dos dados da Receita: quando ele muda, o cursor antigo responde{' '}
            <C>409 cursor_expired</C> e a varredura recomeça.
          </P>
          <Table
            head={['para', 'use']}
            rows={[
              ['Não receber o que você já tem', <span key="1"><C>excluir_cnpjs</C> com CNPJs ou raízes (até {MAX_EXCLUDED} por chamada) ou <C>somente_ineditos=true</C>, que pula tudo o que esta conta já recebeu</span>],
              ['Tirar segmentos', <span key="2"><C>cnae_excluir</C>, <C>divisao_excluir</C>, <C>secao_excluir</C>, <C>natureza_juridica_excluir</C>, <C>porte_excluir</C>, <C>uf_excluir</C>, <C>municipio_excluir</C></span>],
              ['Contato que chega no dono', <span key="3"><C>com_celular=true</C> e <C>email_proprio=true</C> (tira e-mail usado por 5 ou mais empresas, quase sempre o do contador)</span>],
              ['Saber com quem falar', <span key="4"><C>incluir=socios</C>: até 10 sócios por lead, com qualificação e faixa etária; <C>socios_min=2</C> filtra sociedades</span>],
              ['Só o que é novo no mês', <span key="5">a mesma varredura com <C>abertura_de</C> na data da última coleta, ou com <C>somente_ineditos=true</C></span>],
            ]}
          />
          <P>
            Cada lead é cobrado uma vez por conta. Se ele voltar em outra busca, outra página ou na lista de similares, vem com{' '}
            <C>ja_entregue: true</C> e não custa crédito; <C>creditos_usados</C> diz quanto a página custou. Os telefones saem
            prontos para discar, em <C>contato.telefones_detalhe</C> com o tipo (<C>celular</C> ou <C>fixo</C>): a Receita guarda
            celular com 8 dígitos e a API já devolve com o nono.
          </P>

          <H2 id="campos">Campos e códigos</H2>
          <Table
            head={['campo', 'valores']}
            rows={[
              [<C key="1">situacao</C>, 'ATIVA, BAIXADA, INAPTA, SUSPENSA, NULA'],
              [<C key="2">porte</C>, 'MICRO_EMPRESA, EMPRESA_PEQUENO_PORTE, DEMAIS, NAO_INFORMADO'],
              [<C key="3">socios[].tipo</C>, 'PESSOA_FISICA, PESSOA_JURIDICA, ESTRANGEIRO'],
              [<C key="4">socios[].faixa_etaria</C>, '0-12, 13-20, 21-30, …, 71-80, 80+, NAO_SE_APLICA'],
              [<C key="5">socios[].documento</C>, 'CPF mascarado pela Receita (***123456**) ou CNPJ do sócio PJ'],
              [<C key="6">contato.telefones</C>, 'E.164 (+55DDDNÚMERO); números zerados são descartados'],
              [<C key="7">cnae_principal.codigo</C>, 'subclasse CNAE com 7 dígitos, como string'],
              [<C key="8">endereco.municipio_codigo_rf</C>, 'código de município da Receita (não é o do IBGE)'],
              [<C key="9">idade_anos</C>, 'anos desde a abertura, com uma casa decimal'],
            ]}
          />
          <P>
            Sobre os dados: são exatamente os publicados pela Receita. Telefone e e-mail são os informados no cadastro do CNPJ e podem
            estar desatualizados. O CPF dos sócios vem mascarado na origem (LGPD). Ao usar os contatos para prospecção, siga a LGPD:
            base legal, opt-out e nada de spam.
          </P>

          <H2 id="compliance-fontes">Sanções e Dívida Ativa</H2>
          <P>
            Além do cadastro da Receita, cruzamos cada empresa com duas bases públicas, sempre pela raiz do CNPJ (matriz e filiais
            juntas):
          </P>
          <Table
            head={['base', 'o que é', 'atualização']}
            rows={[
              ['CEIS (CGU)', 'Empresas inidôneas e suspensas: impedidas de licitar ou contratar com o poder público', 'diária'],
              ['CNEP (CGU)', 'Empresas punidas pela Lei Anticorrupção (multas, publicação extraordinária)', 'diária'],
              ['CEPIM (CGU)', 'Entidades sem fins lucrativos impedidas de receber transferências federais', 'diária'],
              ['Acordos de leniência (CGU)', 'Acordos firmados pela empresa; aparecem na ficha, mas não contam como sanção', 'diária'],
              ['Dívida Ativa da União (PGFN)', 'Débitos inscritos: não previdenciários, previdenciários e FGTS, inclusive como corresponsável', 'trimestral'],
            ]}
          />
          <P>
            Uma sanção é <b className="text-mist">vigente</b> quando não tem data final ou o prazo ainda não acabou (CEPIM conta sempre, porque a CGU
            tira a entidade da lista quando o impedimento acaba). Na prospecção, <C>sancoes=sem</C> e <C>divida_ativa=sem</C> limpam a lista;{' '}
            <C>divida_ativa_min</C> acha devedores acima de um valor. Cada lead traz <C>compliance.sancoes_vigentes</C> e{' '}
            <C>compliance.divida_ativa_total</C>; o detalhe fica em <C>/empresas/{'{cnpj}'}/compliance</C>.
          </P>
          <P>
            Só entram pessoas jurídicas. As listas da CGU também publicam pessoas físicas, com CPF completo, e a PGFN publica devedores
            pessoa física: nada disso é carregado.
          </P>

          <H2 id="receitas">Receitas</H2>
          <h3 className="mt-5 text-[16px] text-white" style={{ fontWeight: 510 }}>
            Lista de leads em CSV (Python)
          </h3>
          <Code lang="python">{RECIPE_PY}</Code>
          <h3 className="mt-8 text-[16px] text-white" style={{ fontWeight: 510 }}>
            Enriquecer um CRM em lotes (Node.js)
          </h3>
          <Code lang="javascript">{RECIPE_JS}</Code>

          <H2 id="auditoria">Auditoria</H2>
          <P>
            Cada requisição de dados, pela API ou pelo explorador, vira um registro com: <C>request_id</C>, data, chave usada, rota,
            parâmetros, status, código de erro, quantidade de registros, créditos debitados, duração e IP. Consulte em{' '}
            <Link href="/dashboard/uso" className="text-brand">
              Painel → Uso e auditoria
            </Link>{' '}
            ou por API em <a href="#uso" className="text-brand">GET /v1/uso</a>. Créditos têm livro-razão próprio e eventos da conta
            (login, criação e revogação de chave) ficam em Painel → Eventos da conta.
          </P>

          {GROUPS.map((g) => (
            <div key={g}>
              <H2 id={`g-${g.normalize("NFD").replace(/[^a-zA-Z]+/g, "-").toLowerCase()}`}>{g}</H2>
              <div className="mt-6 space-y-10">
                {ENDPOINTS.filter((e) => e.group === g).map((e) => (
                  <EndpointDoc key={e.id} ep={e} />
                ))}
              </div>
            </div>
          ))}
        </main>
      </div>
    </div>
  );
}
