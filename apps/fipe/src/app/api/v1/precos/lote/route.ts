import type { NextRequest } from 'next/server';
import { dataGet, normCodigoFipe } from '@/lib/data';
import { MAX_BATCH } from '@/lib/env';
import { preco } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { readInput } from '@/lib/input';
import { ApiFail, metered, requireCredits } from '@/lib/metered';
import { anoParam, optInt } from '@/lib/v1';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// POST /api/v1/precos/lote — até 100 pares {codigo_fipe, ano_modelo}. 1 crédito por preço encontrado.
export async function POST(req: NextRequest) {
  return metered(req, 'POST /v1/precos/lote', 'API', async (ctx) => {
    const input = await readInput(req);
    const raw = input.itens;
    if (!Array.isArray(raw) || raw.length === 0)
      throw new ApiFail(400, 'invalid_body', 'Envie {"itens": [{"codigo_fipe": "005340-6", "ano_modelo": 2014}, …]}.');
    if (raw.length > MAX_BATCH) throw new ApiFail(400, 'batch_too_large', `Máximo de ${MAX_BATCH} itens por lote.`);
    requireCredits(ctx);
    const ref = optInt(input.referencia, 'referencia');
    const validos: { i: number; codigo: string; ano: number }[] = [];
    const resultados: any[] = raw.map((it: any, i: number) => {
      const codigo = normCodigoFipe(it?.codigo_fipe);
      let ano: number | undefined;
      try {
        ano = anoParam(it?.ano_modelo);
      } catch {
        ano = undefined;
      }
      if (!codigo || ano === undefined) return { codigo_fipe: it?.codigo_fipe ?? null, ano_modelo: it?.ano_modelo ?? null, status: 'invalido' };
      if (validos.length >= ctx.credits) return { codigo_fipe: codigo, ano_modelo: it.ano_modelo, status: 'sem_creditos' };
      validos.push({ i, codigo, ano });
      return null;
    });
    if (validos.length) {
      const r = await dataGet<{ resultados: any[] }>('/api/data/lote', {
        itens: validos.map((v) => `${v.codigo}:${v.ano}`).join(','),
        ref,
      });
      r.resultados.forEach((x, k) => {
        const v = validos[k];
        resultados[v.i] =
          x.status === 'encontrado'
            ? { codigo_fipe: v.codigo, ano_modelo: v.ano === 32000 ? '0km' : v.ano, status: 'encontrado', precos: x.itens.map(preco) }
            : { codigo_fipe: v.codigo, ano_modelo: v.ano === 32000 ? '0km' : v.ano, status: x.status };
      });
    }
    const found = resultados.filter((r) => r.status === 'encontrado').length;
    const resumo = Object.fromEntries(['encontrado', 'nao_encontrado', 'invalido', 'sem_creditos'].map((s) => [s, resultados.filter((r) => r.status === s).length]));
    return { body: { total: raw.length, creditos_usados: found, resumo, resultados }, results: found, cost: found, params: { itens: raw.length, referencia: ref ?? null } };
  });
}
