import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { corsPreflight } from '@/lib/http';
import { metered } from '@/lib/metered';
import { optInt, requireTipo } from '@/lib/v1';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/marcas?tipo= — marcas com preço na referência. Grátis.
export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/marcas', 'API', async () => {
    const sp = new URL(req.url).searchParams;
    const tipo = requireTipo(sp);
    const r = await dataGet<any>('/api/data/marcas', { tipo, ref: optInt(sp.get('referencia'), 'referencia') });
    return { body: { tipo, referencia: r.referencia, itens: r.itens }, results: r.itens.length };
  });
}
