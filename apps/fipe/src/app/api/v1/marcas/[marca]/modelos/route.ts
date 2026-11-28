import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { corsPreflight } from '@/lib/http';
import { metered } from '@/lib/metered';
import { optInt, requireTipo } from '@/lib/v1';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/marcas/{marca}/modelos?tipo= — modelos da marca, com faixa de anos. Grátis.
export async function GET(req: NextRequest, { params }: { params: Promise<{ marca: string }> }) {
  return metered(req, 'GET /v1/marcas/{marca}/modelos', 'API', async () => {
    const sp = new URL(req.url).searchParams;
    const tipo = requireTipo(sp);
    const marca = optInt((await params).marca, 'marca');
    const r = await dataGet<any>('/api/data/modelos', { tipo, marca, ref: optInt(sp.get('referencia'), 'referencia') });
    const itens = r.itens.map((m: any) => ({
      codigo: m.codigo,
      nome: m.nome,
      codigo_fipe: m.codigo_fipe,
      anos: m.anos,
      ano_min: m.ano_min === 32000 ? null : m.ano_min,
      ano_max: m.ano_max === 32000 ? '0km' : m.ano_max,
    }));
    return { body: { tipo, marca, referencia: r.referencia, itens }, results: itens.length };
  });
}
