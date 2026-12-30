import type { NextRequest } from 'next/server';
import { baseRelease, dataGet } from '@/lib/data';
import { MAX_CURSOR_PAGE_SIZE } from '@/lib/env';
import { encodeCursor, parseSearch, type ParsedSearch } from '@/lib/filters';
import { corsPreflight } from '@/lib/http';
import { readInput } from '@/lib/input';
import { chargeLeads, deliveredSet, withDelivered, type LeadOut } from '@/lib/leads';
import { metered, requireCredits, type Ctx } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const OPTIONS = () => corsPreflight();

type Busca = { rows: any[]; total: number; total_mais: boolean; next?: number | null };

// Prospecção: lista de leads filtrada. 1 crédito por lead inédito para a conta (quem já foi entregue
// volta de graça); a contagem é grátis (/contagem). Dois modos: páginas numeradas (até o registro 10.000)
// ou varredura por cursor (sem teto, até 1.000 por página).
async function handle(req: NextRequest, ctx: Ctx) {
  const input = await readInput(req);
  const base = await baseRelease();
  const s = parseSearch(input, { base });
  requireCredits(ctx);
  return s.cursor ? scan(s, ctx, base) : paged(s, ctx, base);
}

async function paged(s: ParsedSearch, ctx: Ctx, base: string | null) {
  // Nunca devolve mais registros do que o saldo cobre.
  const perPage = Math.min(s.perPage, ctx.credits);
  const r = await dataGet<Busca>('/api/busca', {
    ...s.backend,
    full: 1,
    page: Math.floor(((s.page - 1) * s.perPage) / perPage) + 1,
    per_page: perPage,
  });
  const seen = await deliveredSet(ctx.userId, r.rows.map((x) => x.cnpj));
  let leads = withDelivered(r.rows, seen);
  if (s.ineditos) leads = leads.filter((l) => !l.ja_entregue);
  const cost = await chargeLeads(ctx.userId, leads);
  return {
    body: {
      filtros: s.echo,
      base,
      pagina: s.page,
      por_pagina: perPage,
      total: r.total,
      total_e_minimo: r.total_mais,
      tem_mais: s.page * perPage < r.total,
      creditos_usados: cost,
      resultados: leads,
    },
    results: leads.length,
    cost,
    params: { ...s.echo, pagina: s.page, por_pagina: perPage },
  };
}

async function scan(s: ParsedSearch, ctx: Ctx, base: string | null) {
  const want = Math.min(s.perPage, ctx.credits);
  const leads: LeadOut[] = [];
  let after = s.cursor!.after;
  let total = 0;
  let totalMais = false;
  let more = true;
  // Com somente_ineditos, os já entregues são pulados: lê mais lotes até encher a página (ou desistir).
  for (let i = 0; i < (s.ineditos ? 5 : 1) && more && leads.length < want; i++) {
    const batch = s.ineditos ? Math.min(MAX_CURSOR_PAGE_SIZE, Math.max(200, want - leads.length)) : want;
    const r = await dataGet<Busca>('/api/busca', { ...s.backend, full: 1, keyset: 1, after, per_page: batch });
    total = r.total;
    totalMais = r.total_mais;
    const seen = await deliveredSet(ctx.userId, r.rows.map((x) => x.cnpj));
    let used = 0;
    for (const row of r.rows) {
      if (leads.length >= want) break;
      used++;
      after = row.busca_id;
      if (s.ineditos && seen.has(row.cnpj)) continue;
      leads.push(...withDelivered([row], seen));
    }
    more = used < r.rows.length || r.next != null;
  }
  const cost = await chargeLeads(ctx.userId, leads);
  return {
    body: {
      filtros: s.echo,
      base,
      por_pagina: want,
      total,
      total_e_minimo: totalMais,
      tem_mais: more,
      proximo_cursor: more ? encodeCursor(after, s.hash, base) : null,
      creditos_usados: cost,
      resultados: leads,
    },
    results: leads.length,
    cost,
    params: { ...s.echo, cursor: s.cursor!.after, por_pagina: want },
  };
}

export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/prospeccao', 'API', (ctx) => handle(req, ctx));
}
export async function POST(req: NextRequest) {
  return metered(req, 'POST /v1/prospeccao', 'API', (ctx) => handle(req, ctx));
}
