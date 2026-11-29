import type { NextRequest } from 'next/server';
import { dataGet, isValidCnpj, onlyDigits } from '@/lib/data';
import { dividaFrom, formatCnpj, sancoesFrom } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { ApiFail, metered, requireCredits } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/empresas/{cnpj}/compliance — sanções da CGU + Dívida Ativa da União (todas as inscrições).
// 1 crédito por empresa encontrada. Vale para a empresa toda (raiz do CNPJ).
export async function GET(req: NextRequest, { params }: { params: Promise<{ cnpj: string }> }) {
  return metered(req, 'GET /v1/empresas/{cnpj}/compliance', 'API', async (ctx) => {
    const cnpj = onlyDigits((await params).cnpj);
    if (cnpj.length === 14 && !isValidCnpj(cnpj)) throw new ApiFail(400, 'invalid_cnpj', 'CNPJ com dígito verificador inválido.');
    if (cnpj.length !== 14 && cnpj.length !== 8) throw new ApiFail(400, 'invalid_cnpj', 'Informe o CNPJ com 14 dígitos ou a raiz com 8.');
    requireCredits(ctx);
    const d = await dataGet<any>('/api/fontes', { cnpj, limite: 1000 });
    const sancoes = sancoesFrom(d.sancoes);
    const divida = dividaFrom(d.divida_ativa);
    return {
      body: {
        cnpj_basico: d.cnpj_basico,
        cnpj_consultado: cnpj.length === 14 ? formatCnpj(cnpj) : cnpj,
        razao_social: d.razao_social,
        alerta: (sancoes?.vigentes ?? 0) > 0 || !!divida?.tem_divida,
        sancoes,
        divida_ativa: divida,
      },
      results: 1,
      cost: 1,
      params: { cnpj },
    };
  });
}
