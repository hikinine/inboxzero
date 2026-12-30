import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { corsPreflight } from '@/lib/http';
import { metered } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/referencias — meses da Tabela FIPE com preços na base. Grátis.
export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/referencias', 'API', async () => {
    const r = await dataGet<{ itens: any[] }>('/api/data/referencias');
    const itens = r.itens.map((x) => ({
      codigo: x.codigo,
      mes: x.mes,
      precos: { total: x.precos, carros: x.carros, motos: x.motos, caminhoes: x.caminhoes },
    }));
    return { body: { itens }, results: itens.length };
  });
}
