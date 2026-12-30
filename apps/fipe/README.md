# @tasky/fipe — FIPE Data (fipe.codehall.io)

SaaS da **Tabela FIPE por API**: preço por código FIPE, histórico mês a mês, busca com filtros e lote.
Mesmo modelo do `cnpj` (e do `email-checker`): conta, API keys (hash SHA-256), créditos com livro-razão e auditoria.

- Next.js 15 + Prisma. Banco do SaaS: database `fipe` no `main database` do Dokploy.
- **Os preços não ficam aqui.** Ficam no Postgres da VM `lab-amigo`, coletados pelo backfill
  `~/dev/homelab-thiago/fipe-backfill` (fila retomável, mês corrente primeiro e histórico para trás).
  O servidor `dashboard.py` + `fipe_api.py` de lá serve `/api/data/*` e `/api/stats` só com `X-Internal-Token`;
  o Next fala com ele por `DATA_API_URL` (túnel SSH do compose `fipe-tunnel`, porta 8090).
- Porta dev: **3074**.

## Peças

| Caminho | O quê |
|---|---|
| `src/app/page.tsx` | Landing (hero com histórico real tirado da base) |
| `src/app/docs/page.tsx` + `src/lib/openapi.ts` | Documentação e `/api/v1/openapi.json` (mesma fonte) |
| `src/app/dashboard/*` | Painel: chaves, consumo, consulta, uso/auditoria, créditos, eventos |
| `public/status/` + `/api/status` | Cobertura da base (o painel do backfill), público |
| `src/app/api/v1/*` | API pública (API key) |
| `src/app/api/x/*` | Proxy da consulta do painel (sessão, grátis, auditado) |
| `src/lib/metered.ts` | Auth, rate limit, débito de créditos e linha em `api_requests` |

## API v1 (resumo)

| Rota | Custo |
|---|---|
| `GET /api/v1/precos/{codigo_fipe}` | 1 crédito (0 se 404) |
| `GET /api/v1/precos/{codigo_fipe}/historico?ano_modelo=` | 1 |
| `POST /api/v1/precos/lote` | 1 por item encontrado (até 100) |
| `GET/POST /api/v1/busca` | 1 por requisição (até 50 veículos) |
| `GET /api/v1/marcas`, `/marcas/{m}/modelos`, `/marcas/{m}/modelos/{mo}/anos`, `/referencias` | grátis |
| `GET /api/v1/me`, `GET /api/v1/uso` | grátis |

## Rodando localmente

```bash
pnpm install --filter @tasky/fipe...
cp apps/fipe/.env.example apps/fipe/.env
ssh -N -L 8090:localhost:8090 lab-amigo      # dados
pnpm --filter @tasky/fipe db-push
pnpm --filter @tasky/fipe dev                # http://localhost:3074
```

## Deploy

Compose `fipe-app` no Dokploy (projeto Codehall), arquivo em `deploy/compose.yml`, envs pelo Vault Provider
`fipe` (Infisical pessoal → Pessoal/prod `/fipe`). Workflow `.github/workflows/fipe.yml` → `ghcr.io/hikinine/fipe:production`
+ webhook `DOKPLOY_FIPE_WEBHOOK`.
