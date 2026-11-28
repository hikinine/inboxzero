import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { parseSearch } from '@/lib/filters';
import { leadFromRow } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { readInput } from '@/lib/input';
import { metered, requireCredits, type Ctx } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const OPTIONS = () => corsPreflight();

// Prospecção: lista de leads filtrada. 1 crédito por registro devolvido; contagem é grátis (/contagem).
async function handle(req: NextRequest, ctx: Ctx) {
  const input = await readInput(req);
  const s = parseSearch(input);
  requireCredits(ctx);
  // Nunca devolve mais registros do que o saldo cobre.
  const perPage = Math.min(s.perPage, ctx.credits);
  const r = await dataGet<{ rows: any[]; total: number; total_mais: boolean }>('/api/busca', {
    ...s.backend,
    full: 1,
    page: Math.floor(((s.page - 1) * s.perPage) / perPage) + 1,
    per_page: perPage,
  });
  const leads = r.rows.map(leadFromRow);
  return {
    body: {
      filtros: s.echo,
      pagina: s.page,
      por_pagina: perPage,
      total: r.total,
      total_e_minimo: r.total_mais,
      tem_mais: s.page * perPage < r.total,
      resultados: leads,
    },
    results: leads.length,
    cost: leads.length,
    params: { ...s.echo, pagina: s.page, por_pagina: perPage },
  };
}

export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/prospeccao', 'API', (ctx) => handle(req, ctx));
}
export async function POST(req: NextRequest) {
  return metered(req, 'POST /v1/prospeccao', 'API', (ctx) => handle(req, ctx));
}
