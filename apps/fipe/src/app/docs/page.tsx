import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { CopyButton } from '@/components/CopyButton';
import { getSessionUser } from '@/lib/auth';
import { MAX_BATCH, MAX_PAGE_SIZE, RATE_LIMIT_PER_MIN, SIGNUP_BONUS_CREDITS } from '@/lib/env';
import { BASE_URL, ENDPOINTS, ERRORS, type Endpoint } from '@/lib/openapi';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Documentação da API · FIPE Data' };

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
  ['campos', 'Campos e códigos'],
  ['cobertura', 'Cobertura da base'],
  ['receitas', 'Receitas'],
  ['auditoria', 'Auditoria'],
];

const GROUPS = ['Preços', 'Busca', 'Catálogo', 'Conta e auditoria'] as const;

const RECIPE_PY = `import os, requests

API = "https://fipe.codehall.io/api/v1"
H = {"Authorization": f"Bearer {os.environ['FIPE_API_KEY']}"}

# frota: (código FIPE, ano-modelo)
frota = [("005340-6", 2014), ("004517-9", 2022), ("811147-2", 2023)]

r = requests.post(f"{API}/precos/lote", headers=H,
                  json={"itens": [{"codigo_fipe": c, "ano_modelo": a} for c, a in frota]})
r.raise_for_status()
total = 0
for item in r.json()["resultados"]:
    if item["status"] == "encontrado":
        p = item["precos"][0]
        total += p["valor"]
        print(p["modelo"]["nome"], p["ano_modelo"] or "0km", p["valor_formatado"])
    else:
        print(item["codigo_fipe"], item["status"])
print("frota vale", total, "· créditos restantes:", r.headers["X-Credits-Remaining"])`;

const RECIPE_JS = `// Navegar no catálogo (grátis) e só pagar pelo preço
const API = "https://fipe.codehall.io/api/v1";
const headers = { Authorization: \`Bearer \${process.env.FIPE_API_KEY}\` };
const get = (p) => fetch(API + p, { headers }).then((r) => r.json());

const { itens: marcas } = await get("/marcas?tipo=motos");
const honda = marcas.find((m) => m.nome.toUpperCase().includes("HONDA"));
const { itens: modelos } = await get(\`/marcas/\${honda.codigo}/modelos?tipo=motos\`);
const cg = modelos.find((m) => m.nome.startsWith("CG 160"));
const { itens: anos } = await get(\`/marcas/\${honda.codigo}/modelos/\${cg.codigo}/anos?tipo=motos\`);

// só aqui gasta 1 crédito:
const ano = anos[0].ano_modelo ?? "0km";
const preco = await get(\`/precos/\${cg.codigo_fipe}?ano_modelo=\${ano}\`);
console.log(preco.itens[0].valor_formatado);`;

export default async function DocsPage() {
  const user = await getSessionUser();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-graphite/70 bg-void/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-page items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 text-[15px] text-white" style={{ fontWeight: 510 }}>
            <BrandMark size={19} /> FIPE Data <span className="text-ash">/ docs</span>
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
            A FIPE Data API entrega a <b className="text-mist">Tabela FIPE</b> (preço médio de veículos no Brasil) de carros, motos e
            caminhões: preço por código FIPE, histórico mês a mês, busca por nome com filtros de ano e valor e consultas em lote. Tudo
            em JSON, autenticado por chave, cobrado em créditos e registrado na sua trilha de auditoria.
          </P>
          <P>
            URL base: <C>{BASE_URL}</C>. Especificação OpenAPI 3.1 em{' '}
            <a className="text-brand" href="/api/v1/openapi.json">
              /api/v1/openapi.json
            </a>
            .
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
              No{' '}
              <Link href="/dashboard" className="text-brand">
                painel
              </Link>
              , gere uma API key (ela aparece uma única vez).
            </li>
            <li>Consulte um preço:</li>
          </ol>
          <Code>{`export FIPE_API_KEY="fipe_…"
curl "${BASE_URL}/precos/005340-6?ano_modelo=2014" -H "Authorization: Bearer $FIPE_API_KEY"`}</Code>
          <P>
            Não sabe o código FIPE? Navegue de graça em <C>/marcas</C> → <C>/marcas/&#123;marca&#125;/modelos</C> → <C>…/anos</C>, ou
            use <C>/busca?q=onix</C>.
          </P>

          <H2 id="autenticacao">Autenticação</H2>
          <P>
            Envie a chave no header <C>Authorization: Bearer fipe_…</C> (ou <C>x-api-key</C>). Guardamos só o hash SHA-256: se perder,
            gere outra e revogue a antiga. Crie uma chave por integração para separar o consumo na auditoria. Não exponha a chave em
            front-end público.
          </P>

          <H2 id="creditos">Créditos</H2>
          <Table
            head={['operação', 'custo']}
            rows={[
              ['Preço (GET /precos/{codigo_fipe})', '1 crédito se encontrar; 0 se 404'],
              ['Histórico (GET /precos/{codigo_fipe}/historico)', '1 crédito'],
              ['Lote (POST /precos/lote)', '1 crédito por item encontrado'],
              ['Busca (GET/POST /busca)', '1 crédito por requisição (até 50 veículos)'],
              ['Catálogo (/marcas, /modelos, /anos, /referencias), /me, /uso', 'grátis'],
              ['Consulta pelo painel web', 'grátis'],
              ['Erros (4xx/5xx)', 'grátis'],
            ]}
          />
          <P>
            Com saldo zero, as rotas pagas respondem <C>402</C>. Num lote, os itens que excedem o saldo voltam com <C>sem_creditos</C>.
            Cada débito entra no livro-razão com o saldo resultante e o <C>request_id</C> que o gerou.
          </P>

          <H2 id="limites">Limites e headers</H2>
          <Table
            head={['limite', 'valor']}
            rows={[
              ['Requisições por chave', `${RATE_LIMIT_PER_MIN} por minuto`],
              ['Veículos por página (busca)', `até ${MAX_PAGE_SIZE}`],
              ['Resultados por filtro de busca', 'até 5.000'],
              ['Itens por lote', `até ${MAX_BATCH}`],
            ]}
          />
          <Table
            head={['header', 'significado']}
            rows={[
              [<C key="1">X-Request-Id</C>, 'Id da requisição na sua auditoria.'],
              [<C key="2">X-Credits-Used</C>, 'Créditos debitados por esta chamada.'],
              [<C key="3">X-Credits-Remaining</C>, 'Saldo após a chamada.'],
              [<C key="4">X-RateLimit-Limit / -Remaining / -Reset</C>, 'Janela de 1 minuto; Reset em epoch (s).'],
              [<C key="5">Retry-After</C>, 'Só no 429.'],
            ]}
          />

          <H2 id="erros">Erros</H2>
          <Code lang="json">{`{
  "error": {
    "code": "not_found",
    "message": "sem preço para esse código/ano nesta referência",
    "request_id": "req_3kq9…"
  }
}`}</Code>
          <Table
            head={['status', 'code', 'quando']}
            rows={ERRORS.map(([s, c, d]) => [
              <span key="s" className="mono">
                {s}
              </span>,
              <span key="c" className="mono text-[12px] text-mist">
                {c}
              </span>,
              d,
            ])}
          />

          <H2 id="campos">Campos e códigos</H2>
          <Table
            head={['campo', 'valores']}
            rows={[
              [<C key="1">tipo</C>, 'carros, motos, caminhoes'],
              [<C key="2">codigo_fipe</C>, 'string 000000-0; o mesmo código cobre vários anos e combustíveis'],
              [<C key="3">ano_modelo</C>, 'inteiro; null quando zero_km = true (a FIPE codifica 0 km como 32000)'],
              [<C key="4">ano_codigo</C>, 'código do ano na FIPE (ex.: 2014-3 = 2014 Diesel)'],
              [<C key="5">valor</C>, 'número em reais; valor_formatado traz “R$ 86.472,00”'],
              [<C key="6">referencia</C>, '{codigo, mes}: o mês da Tabela FIPE do preço'],
              [<C key="7">autenticacao</C>, 'código de autenticação da consulta, como publicado pela FIPE'],
            ]}
          />

          <H2 id="cobertura">Cobertura da base</H2>
          <P>
            Coletamos a Tabela FIPE oficial continuamente: o mês corrente entra primeiro e o histórico vai sendo completado para trás,
            mês a mês. <C>/referencias</C> diz quais meses já estão disponíveis e quantos preços cada um tem. O andamento da coleta é
            público em{' '}
            <a href="/status" className="text-brand">
              /status
            </a>
            .
          </P>

          <H2 id="receitas">Receitas</H2>
          <h3 className="mt-5 text-[16px] text-white" style={{ fontWeight: 510 }}>
            Avaliar uma frota em lote (Python)
          </h3>
          <Code lang="python">{RECIPE_PY}</Code>
          <h3 className="mt-8 text-[16px] text-white" style={{ fontWeight: 510 }}>
            Do catálogo ao preço (Node.js)
          </h3>
          <Code lang="javascript">{RECIPE_JS}</Code>

          <H2 id="auditoria">Auditoria</H2>
          <P>
            Cada requisição, pela API ou pela consulta no painel, vira um registro com <C>request_id</C>, data, chave, rota, parâmetros,
            status, registros, créditos, duração e IP. Veja em{' '}
            <Link href="/dashboard/uso" className="text-brand">
              Painel → Uso e auditoria
            </Link>{' '}
            ou em{' '}
            <a href="#uso" className="text-brand">
              GET /v1/uso
            </a>
            .
          </P>

          {GROUPS.map((g) => (
            <div key={g}>
              <H2 id={`g-${g.normalize('NFD').replace(/[^a-zA-Z]+/g, '-').toLowerCase()}`}>{g}</H2>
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
