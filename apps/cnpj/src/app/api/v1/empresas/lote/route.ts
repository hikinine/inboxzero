import type { NextRequest } from 'next/server';
import { DataError, dataGet, isValidCnpj, onlyDigits } from '@/lib/data';
import { MAX_BATCH } from '@/lib/env';
import { companyFromFicha } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { readInput } from '@/lib/input';
import { ApiFail, metered, requireCredits } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
export const OPTIONS = () => corsPreflight();

async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

// POST /api/v1/empresas/lote — enriquece até 100 CNPJs. 1 crédito por empresa encontrada.
export async function POST(req: NextRequest) {
  return metered(req, 'POST /v1/empresas/lote', 'API', async (ctx) => {
    const input = await readInput(req);
    const raw = input.cnpjs;
    if (!Array.isArray(raw) || raw.length === 0) throw new ApiFail(400, 'invalid_body', 'Envie {"cnpjs": ["…", …]}.');
    if (raw.length > MAX_BATCH) throw new ApiFail(400, 'batch_too_large', `Máximo de ${MAX_BATCH} CNPJs por lote.`);
    requireCredits(ctx);
    const cnpjs = [...new Set(raw.map((c) => onlyDigits(String(c))))];
    let budget = ctx.credits;
    const resultados = await pool(cnpjs, 6, async (cnpj) => {
      if (!isValidCnpj(cnpj)) return { cnpj, status: 'invalido' as const };
      if (budget <= 0) return { cnpj, status: 'sem_creditos' as const };
      budget--; // reserva; devolvida se não achar
      try {
        const d = await dataGet(`/api/cnpj/${cnpj}`);
        return { cnpj, status: 'encontrado' as const, empresa: companyFromFicha(d) };
      } catch (e) {
        budget++;
        if (e instanceof DataError && e.status === 404) return { cnpj, status: 'nao_encontrado' as const };
        return { cnpj, status: 'erro' as const, erro: (e as Error).message };
      }
    });
    const found = resultados.filter((r) => r.status === 'encontrado').length;
    const resumo = Object.fromEntries(
      ['encontrado', 'nao_encontrado', 'invalido', 'sem_creditos', 'erro'].map((s) => [s, resultados.filter((r) => r.status === s).length]),
    );
    return {
      body: { total: cnpjs.length, creditos_usados: found, resumo, resultados },
      results: found,
      cost: found,
      params: { cnpjs: cnpjs.length, amostra: cnpjs.slice(0, 5) },
    };
  });
}
