import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { anoSemPreco } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { metered } from '@/lib/metered';
import { optInt, requireTipo } from '@/lib/v1';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/marcas/{marca}/modelos/{modelo}/anos?tipo= — anos/combustíveis do modelo (sem preço). Grátis.
export async function GET(req: NextRequest, { params }: { params: Promise<{ marca: string; modelo: string }> }) {
  return metered(req, 'GET /v1/marcas/{marca}/modelos/{modelo}/anos', 'API', async () => {
    const sp = new URL(req.url).searchParams;
    const tipo = requireTipo(sp);
    const p = await params;
    const r = await dataGet<any>('/api/data/anos', {
      tipo,
      marca: optInt(p.marca, 'marca'),
      modelo: optInt(p.modelo, 'modelo'),
      ref: optInt(sp.get('referencia'), 'referencia'),
    });
    const itens = r.itens.map(anoSemPreco);
    return { body: { tipo, referencia: r.referencia, modelo: r.itens[0]?.modelo_nome ?? null, itens }, results: itens.length };
  });
}
