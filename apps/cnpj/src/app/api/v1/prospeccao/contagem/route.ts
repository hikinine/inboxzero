import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { parseSearch } from '@/lib/filters';
import { corsPreflight } from '@/lib/http';
import { readInput } from '@/lib/input';
import { metered, type Ctx } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const OPTIONS = () => corsPreflight();

// Quantos leads um filtro traz (até 1.000.000) — grátis, para dimensionar antes de pagar.
async function handle(req: NextRequest, _ctx: Ctx) {
  const s = parseSearch(await readInput(req), { pagination: false });
  const r = await dataGet<{ total: number; total_mais: boolean }>('/api/busca', { ...s.backend, per_page: 1, cap: 1_000_000 });
  return { body: { filtros: s.echo, total: r.total, total_e_minimo: r.total_mais }, params: s.echo };
}

export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/prospeccao/contagem', 'API', (ctx) => handle(req, ctx));
}
export async function POST(req: NextRequest) {
  return metered(req, 'POST /v1/prospeccao/contagem', 'API', (ctx) => handle(req, ctx));
}
