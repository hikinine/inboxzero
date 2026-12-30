import type { NextRequest } from 'next/server';
import { dataGet, normCodigoFipe } from '@/lib/data';
import { corsPreflight } from '@/lib/http';
import { ApiFail, metered, requireCredits } from '@/lib/metered';
import { anoParam } from '@/lib/v1';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// GET /api/v1/precos/{codigo_fipe}/historico?ano_modelo= — série mensal de preços. 1 crédito.
export async function GET(req: NextRequest, { params }: { params: Promise<{ codigo: string }> }) {
  return metered(req, 'GET /v1/precos/{codigo_fipe}/historico', 'API', async (ctx) => {
    const codigo = normCodigoFipe((await params).codigo);
    if (!codigo) throw new ApiFail(400, 'invalid_codigo_fipe', 'Código FIPE inválido. Use o formato 000000-0.');
    const sp = new URL(req.url).searchParams;
    const ano = anoParam(sp.get('ano_modelo'));
    if (ano === undefined) throw new ApiFail(400, 'invalid_param', 'Informe "ano_modelo" (ex.: 2019 ou 0km).');
    requireCredits(ctx);
    const r = await dataGet<any>('/api/data/historico', { codigo_fipe: codigo, ano_modelo: ano, combustivel: sp.get('combustivel') });
    const serie = r.serie.map((x: any) => ({
      referencia: { codigo: x.ref, mes: x.mes },
      valor: Number(x.valor),
      valor_formatado: brl.format(Number(x.valor)),
      combustivel: x.combustivel,
    }));
    const first = serie[0]?.valor;
    const last = serie[serie.length - 1]?.valor;
    const v0 = r.serie[0];
    return {
      body: {
        codigo_fipe: codigo,
        marca: v0?.marca_nome ?? null,
        modelo: v0?.modelo_nome ?? null,
        ano_modelo: ano === 32000 ? null : ano,
        zero_km: ano === 32000,
        meses: serie.length,
        variacao_percentual: first && last ? Math.round(((last - first) / first) * 10000) / 100 : null,
        serie,
      },
      results: serie.length,
      cost: 1,
      params: { codigo_fipe: codigo, ano_modelo: ano },
    };
  });
}
