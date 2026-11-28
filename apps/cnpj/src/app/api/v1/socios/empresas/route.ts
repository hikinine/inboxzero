import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { formatCnpj, PORTES, SITUACOES } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { ApiFail, metered, requireCredits } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/socios/empresas?nome=&documento= — todas as empresas de um sócio. 1 crédito.
export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/socios/empresas', 'API', async (ctx) => {
    const sp = new URL(req.url).searchParams;
    const nome = (sp.get('nome') ?? '').trim().toUpperCase();
    const documento = (sp.get('documento') ?? '').trim() || undefined;
    if (!nome) throw new ApiFail(400, 'invalid_filter', 'Informe "nome" exatamente como em /v1/socios (e "documento", se houver).');
    requireCredits(ctx);
    const r = await dataGet<{ empresas: any[] }>('/api/socio', { nome, doc: documento });
    const empresas = r.empresas.map((e) => ({
      cnpj: e.cnpj,
      cnpj_formatado: e.cnpj ? formatCnpj(e.cnpj) : null,
      razao_social: e.razao_social,
      qualificacao: e.qualificacao,
      data_entrada: e.data_entrada_sociedade,
      situacao: SITUACOES[e.situacao_cadastral] ?? null,
      porte: PORTES[e.porte] ?? null,
      capital_social: e.capital_social,
      uf: e.uf,
      municipio: e.municipio_nome,
      cnae_principal: { codigo: e.cnae_fiscal_principal ? String(e.cnae_fiscal_principal).padStart(7, '0') : null, descricao: e.cnae_descricao },
      abertura: e.data_inicio_atividade,
    }));
    return { body: { nome, documento: documento ?? null, total: empresas.length, empresas }, results: empresas.length, cost: 1 };
  });
}
