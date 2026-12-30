# @tasky/cnpj — CNPJ Data (cnpj.codehall.io)

SaaS de **enriquecimento e prospecção de empresas** sobre os dados abertos do CNPJ da Receita Federal.
Mesmo modelo do `email-checker`: conta, API keys (hash SHA-256), créditos com livro-razão e auditoria.

- Next.js 15 (App Router) + Prisma. Banco do SaaS: database `cnpj` no `main database` do Dokploy.
- **Os dados de CNPJ não ficam aqui.** Ficam no Postgres da VM `lab-amigo` (~45 GB, 225 mi de linhas),
  servidos pelo backend Python `~/dev/homelab-thiago/cnpj-app/server.py`. O Next fala com ele por
  `DATA_API_URL` (o túnel SSH do compose `fipe-tunnel`, porta 8091) com o header `X-Internal-Token`.
- A carga mensal da Receita é do `cnpj-loader` na VM (ver `~/dev/homelab-thiago`).
- A prospecção de ativos lê duas tabelas montadas pelo loader: `busca` (estreita, só filtros) e `leads` (a linha
  completa do lead, com sócios resumidos), as duas com o mesmo `id` na ordem (uf, municipio, cnae, cnpj). O cursor
  anda por esse `id`: os discos da VM são rígidos e ler as tabelas largas custa ~10 ms por lead. Os ids mudam a cada
  carga mensal, por isso o cursor carrega o mês da base e expira quando ele muda.
- Porta dev: **3073**.

## Peças

| Caminho | O quê |
|---|---|
| `src/app/page.tsx` | Landing |
| `src/app/docs/page.tsx` + `src/lib/openapi.ts` | Documentação e `/api/v1/openapi.json` (mesma fonte) |
| `src/app/dashboard/*` | Painel: chaves, consumo, uso/auditoria, créditos, eventos |
| `public/explorer/` | Explorador (SPA estático) em `/explorer`, falando com `/api/x/*` (sessão) |
| `src/app/api/v1/*` | API pública (API key) |
| `src/lib/metered.ts` | Toda requisição de dados: auth, rate limit, débito de créditos e linha em `api_requests` |
| `src/lib/filters.ts` | Filtros públicos de prospecção → parâmetros do backend |
| `src/lib/format.ts` | Registro cru da Receita → JSON público estável |

## API v1 (resumo)

| Rota | Custo |
|---|---|
| `GET /api/v1/empresas/{cnpj}` | 1 crédito (0 se 404) |
| `POST /api/v1/empresas/lote` | 1 por CNPJ encontrado (até 100) |
| `GET /api/v1/empresas/{cnpj}/relacionadas` | 1 |
| `GET/POST /api/v1/prospeccao` | 1 por lead inédito para a conta (`delivered_leads`); já entregue = grátis |
| `GET/POST /api/v1/prospeccao` com `cursor` | idem; varredura sem teto, até 1.000 por página |
| `GET/POST /api/v1/prospeccao/contagem` | grátis (conta até 1 milhão) |
| `GET/POST /api/v1/prospeccao/agregado` | grátis |
| `GET /api/v1/empresas/{cnpj}/similares` | 1 por lead inédito |
| `GET /api/v1/socios`, `GET /api/v1/socios/empresas` | 1 |
| `GET /api/v1/referencias/{cnaes,divisoes,municipios,naturezas}` | grátis |
| `GET /api/v1/me`, `GET /api/v1/uso` | grátis |

## Rodando localmente

```bash
pnpm install --filter @tasky/cnpj...
cp apps/cnpj/.env.example apps/cnpj/.env   # aponte CNPJ_DATABASE_URL e DATA_API_URL
pnpm --filter @tasky/cnpj db-push
pnpm --filter @tasky/cnpj dev              # http://localhost:3073
```

Para ter dados em dev, abra um túnel para a VM: `ssh -N -L 8091:localhost:8091 lab-amigo` e use
`DATA_API_URL=http://localhost:8091` com o mesmo `DATA_API_TOKEN` do `CNPJ_INTERNAL_TOKEN` da VM.

## Deploy

Compose `cnpj-app` no Dokploy (projeto Codehall), arquivo em `deploy/compose.yml`. Envs pelo Vault
Provider `cnpj` (Infisical pessoal → Pessoal/prod `/cnpj`). O workflow `.github/workflows/cnpj.yml` builda
`ghcr.io/hikinine/cnpj:production` em push na main e chama o webhook `DOKPLOY_CNPJ_WEBHOOK`.

Créditos manuais (até existir cobrança):

```sql
-- no database cnpj
with u as (update users set credits = credits + 5000 where email = 'x@y.com' returning id, credits)
insert into credit_ledger (id, "userId", delta, "balanceAfter", reason)
select gen_random_uuid()::text, id, 5000, credits, 'admin_grant' from u;
```
