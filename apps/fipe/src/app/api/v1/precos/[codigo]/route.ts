import type { NextRequest } from 'next/server';
import { dataGet, normCodigoFipe } from '@/lib/data';
import { preco } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { ApiFail, metered, requireCredits } from '@/lib/metered';
import { anoParam, optInt } from '@/lib/v1';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/precos/{codigo_fipe}?ano_modelo=&combustivel=&referencia= — preço FIPE. 1 crédito (0 se 404).
export async function GET(req: NextRequest, { params }: { params: Promise<{ codigo: string }> }) {
  return metered(req, 'GET /v1/precos/{codigo_fipe}', 'API', async (ctx) => {
    const codigo = normCodigoFipe((await params).codigo);
    if (!codigo) throw new ApiFail(400, 'invalid_codigo_fipe', 'Código FIPE inválido. Use o formato 000000-0.');
    const sp = new URL(req.url).searchParams;
    const ano = anoParam(sp.get('ano_modelo'));
    requireCredits(ctx);
    const r = await dataGet<any>('/api/data/preco', {
      codigo_fipe: codigo,
      ano_modelo: ano,
      combustivel: sp.get('combustivel'),
      ref: optInt(sp.get('referencia'), 'referencia'),
    });
    const itens = r.itens.map(preco);
    return {
      body: { codigo_fipe: codigo, referencia: r.referencia, itens },
      results: itens.length,
      cost: 1,
      params: { codigo_fipe: codigo, ano_modelo: ano ?? null, referencia: r.referencia.codigo },
    };
  });
}
