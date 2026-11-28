import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { MAX_PAGE_SIZE } from '@/lib/env';
import { preco, tipoParam } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { readInput } from '@/lib/input';
import { ApiFail, metered, requireCredits, type Ctx } from '@/lib/metered';
import { anoParam, optInt } from '@/lib/v1';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

const ORDENS = ['relevancia', 'valor_asc', 'valor_desc', 'ano_desc', 'ano_asc', 'nome'];

// Busca por nome/filtros com preço. 1 crédito por requisição (até 50 veículos).
async function handle(req: NextRequest, ctx: Ctx) {
  const i = await readInput(req);
  const q = i.q != null ? String(i.q).trim().slice(0, 80) : '';
  const tipo = i.tipo ? tipoParam(String(i.tipo)) : null;
  if (i.tipo && !tipo) throw new ApiFail(400, 'invalid_tipo', '"tipo" deve ser carros, motos ou caminhoes.');
  const ordem = i.ordem ? String(i.ordem) : undefined;
  if (ordem && !ORDENS.includes(ordem)) throw new ApiFail(400, 'invalid_param', `"ordem" deve ser um de: ${ORDENS.join(', ')}.`);
  const por = optInt(i.por_pagina, 'por_pagina') ?? 25;
  if (por < 1 || por > MAX_PAGE_SIZE) throw new ApiFail(400, 'invalid_param', `"por_pagina" deve estar entre 1 e ${MAX_PAGE_SIZE}.`);
  const filtros: Record<string, any> = {
    q: q || undefined,
    tipo: tipo ?? undefined,
    marca: optInt(i.marca, 'marca'),
    ano_min: optInt(i.ano_min, 'ano_min'),
    ano_max: optInt(i.ano_max, 'ano_max'),
    valor_min: i.valor_min != null && i.valor_min !== '' ? Number(i.valor_min) : undefined,
    valor_max: i.valor_max != null && i.valor_max !== '' ? Number(i.valor_max) : undefined,
    combustivel: i.combustivel ? String(i.combustivel) : undefined,
    zero_km: i.zero_km === true || i.zero_km === 'true' ? true : undefined,
    referencia: optInt(i.referencia, 'referencia'),
    ordem,
  };
  if (Number.isNaN(filtros.valor_min) || Number.isNaN(filtros.valor_max)) throw new ApiFail(400, 'invalid_param', 'valor_min/valor_max devem ser números.');
  if (!q && Object.entries(filtros).every(([k, v]) => v === undefined || k === 'ordem' || k === 'referencia'))
    throw new ApiFail(400, 'missing_filter', 'Informe "q" ou pelo menos um filtro (tipo, marca, ano_min, valor_max…).');
  requireCredits(ctx);
  const pagina = optInt(i.pagina, 'pagina') ?? 1;
  const r = await dataGet<any>('/api/data/busca', {
    ...filtros,
    zero_km: filtros.zero_km ? 1 : undefined,
    ref: filtros.referencia,
    referencia: undefined,
    pagina,
    por_pagina: por,
  });
  const itens = r.itens.map(preco);
  const echo = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v !== undefined));
  return {
    body: { filtros: echo, referencia: r.referencia, pagina, por_pagina: por, total: r.total, total_e_minimo: r.total_e_minimo, tem_mais: pagina * por < r.total, resultados: itens },
    results: itens.length,
    cost: 1,
    params: { ...echo, pagina, por_pagina: por },
  };
}

export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/busca', 'API', (ctx) => handle(req, ctx));
}
export async function POST(req: NextRequest) {
  return metered(req, 'POST /v1/busca', 'API', (ctx) => handle(req, ctx));
}
