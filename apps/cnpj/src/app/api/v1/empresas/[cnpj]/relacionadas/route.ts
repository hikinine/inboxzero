import type { NextRequest } from 'next/server';
import { dataGet, onlyDigits } from '@/lib/data';
import { formatCnpj, SITUACOES } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { ApiFail, metered, requireCredits } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/empresas/{cnpj}/relacionadas — outras empresas dos mesmos sócios. 1 crédito.
export async function GET(req: NextRequest, { params }: { params: Promise<{ cnpj: string }> }) {
  return metered(req, 'GET /v1/empresas/{cnpj}/relacionadas', 'API', async (ctx) => {
    const d = onlyDigits((await params).cnpj);
    if (d.length !== 14 && d.length !== 8) throw new ApiFail(400, 'invalid_cnpj', 'Informe o CNPJ (14 dígitos) ou a raiz (8).');
    requireCredits(ctx);
    const rows = await dataGet<any[]>('/api/relacionadas', { basico: d.slice(0, 8) });
    const empresas = rows.map((r) => ({
      via_socio: { nome: r.nome_socio, documento: r.cnpj_cpf_socio },
      cnpj: r.cnpj,
      cnpj_formatado: r.cnpj ? formatCnpj(r.cnpj) : null,
      razao_social: r.razao_social,
      qualificacao: r.qualificacao,
      situacao: SITUACOES[r.situacao_cadastral] ?? null,
    }));
    return { body: { cnpj_basico: d.slice(0, 8), total: empresas.length, empresas }, results: empresas.length, cost: 1 };
  });
}
