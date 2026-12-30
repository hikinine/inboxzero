import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { FAIXA_ETARIA, TIPO_SOCIO } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { ApiFail, metered, requireCredits } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/socios?q= — busca pessoas/empresas sócias por nome (ou miolo do CPF). 1 crédito.
export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/socios', 'API', async (ctx) => {
    const sp = new URL(req.url).searchParams;
    const q = (sp.get('q') ?? '').trim();
    if (q.length < 3) throw new ApiFail(400, 'invalid_filter', 'Informe "q" com pelo menos 3 caracteres (nome ou os 6 dígitos do meio do CPF).');
    const tipo = sp.get('tipo');
    const tipoCode = tipo ? Object.entries(TIPO_SOCIO).find(([, v]) => v === tipo.toUpperCase())?.[0] : undefined;
    if (tipo && !tipoCode) throw new ApiFail(400, 'invalid_filter', '"tipo" deve ser PESSOA_FISICA, PESSOA_JURIDICA ou ESTRANGEIRO.');
    requireCredits(ctx);
    const r = await dataGet<{ rows: any[] }>('/api/socios', { q, tipo: tipoCode });
    const socios = r.rows.map((s) => ({
      nome: s.nome_socio,
      documento: s.cnpj_cpf_socio,
      tipo: TIPO_SOCIO[s.tipo] ?? null,
      faixa_etaria: FAIXA_ETARIA[s.faixa_etaria] ?? null,
      empresas: s.empresas,
      primeira_entrada: s.primeira_entrada,
    }));
    return { body: { q, total: socios.length, socios }, results: socios.length, cost: 1, params: { q, tipo } };
  });
}
