import type { NextRequest } from 'next/server';
import { dataGet, isValidCnpj, onlyDigits } from '@/lib/data';
import { parseSimilar } from '@/lib/filters';
import { formatCnpj, PORTES } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { chargeLeads, deliveredSet, withDelivered } from '@/lib/leads';
import { ApiFail, metered, requireCredits } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const OPTIONS = () => corsPreflight();

// GET /api/v1/empresas/{cnpj}/similares — empresas ativas parecidas com a de referência (mesmo CNAE principal,
// mesma região, porte e capital próximos). 1 crédito por lead inédito para a conta.
export async function GET(req: NextRequest, { params }: { params: Promise<{ cnpj: string }> }) {
  return metered(req, 'GET /v1/empresas/{cnpj}/similares', 'API', async (ctx) => {
    const cnpj = onlyDigits((await params).cnpj);
    if (!isValidCnpj(cnpj)) throw new ApiFail(400, 'invalid_cnpj', 'Informe um CNPJ válido com 14 dígitos.');
    const s = parseSimilar(Object.fromEntries(new URL(req.url).searchParams.entries()));
    requireCredits(ctx);
    const perPage = Math.min(s.perPage, ctx.credits);
    const r = await dataGet<{ referencia: any; rows: any[]; total: number; total_mais: boolean }>('/api/similares', {
      ...s.backend,
      cnpj,
      page: Math.floor(((s.page - 1) * s.perPage) / perPage) + 1,
      per_page: perPage,
    });
    const seen = await deliveredSet(ctx.userId, r.rows.map((x) => x.cnpj));
    let leads = withDelivered(r.rows, seen);
    if (s.ineditos) leads = leads.filter((l) => !l.ja_entregue);
    const cost = await chargeLeads(ctx.userId, leads);
    const ref = r.referencia;
    return {
      body: {
        referencia: {
          cnpj: ref.cnpj,
          cnpj_formatado: formatCnpj(ref.cnpj),
          razao_social: ref.razao_social,
          cnae_principal: { codigo: String(ref.cnae).padStart(7, '0'), descricao: ref.cnae_descricao ?? null },
          municipio: ref.municipio_nome ?? null,
          uf: ref.uf ?? null,
          porte: PORTES[ref.porte] ?? null,
          capital_social: ref.capital ?? null,
        },
        filtros: s.echo,
        pagina: s.page,
        por_pagina: perPage,
        total: r.total,
        total_e_minimo: r.total_mais,
        tem_mais: s.page * perPage < r.total,
        creditos_usados: cost,
        resultados: leads,
      },
      results: leads.length,
      cost,
      params: { cnpj, ...s.echo, pagina: s.page, por_pagina: perPage },
    };
  });
}
