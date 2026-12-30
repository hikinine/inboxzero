import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { dataFetch, dataGet } from '@/lib/data';
import { EXPORT_MAX_ROWS } from '@/lib/env';
import { apiError } from '@/lib/http';
import { ApiFail, metered, requireCredits } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Proxy do explorador web (sessão) para o backend de dados. Navegar é grátis; exportar CSV custa
// 1 crédito por linha. Autocomplete e meta não entram na auditoria (seriam ruído).
const QUIET = new Set(['meta', 'ac']);
const ALLOWED = new Set(['meta', 'ac', 'busca', 'cnpj', 'relacionadas', 'socios', 'socio', 'rede', 'analise', 'export.csv']);

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path;
  const head = path[0];
  if (!ALLOWED.has(head) || path.some((p) => p.includes('..'))) return apiError(404, 'not_found', 'Rota inexistente.');
  const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
  const upstream = `/api/${path.map(encodeURIComponent).join('/')}`;

  if (QUIET.has(head)) {
    if (!(await getSessionUser())) return NextResponse.json({ erro: 'Faça login.', code: 'unauthorized' }, { status: 401 });
    try {
      return NextResponse.json(await dataGet(upstream, sp));
    } catch (e: any) {
      return NextResponse.json({ erro: e.message }, { status: e.status ?? 500 });
    }
  }

  const res = await metered(req, `EXPLORER /x/${head}`, 'EXPLORER', async (ctx) => {
    if (head === 'export.csv') {
      requireCredits(ctx);
      const limite = Math.min(EXPORT_MAX_ROWS, ctx.credits);
      const r = await dataFetch(upstream, { ...sp, limite }, 90_000);
      if (!r.ok) throw new ApiFail(r.status, 'export_failed', ((await r.json().catch(() => null)) as any)?.erro ?? 'Falha ao exportar.');
      const text = await r.text();
      const rows = Math.max(0, text.split('\n').filter((l) => l.trim()).length - 1);
      return {
        body: null,
        raw: { body: text, contentType: 'text/csv; charset=utf-8', filename: 'cnpj-leads.csv' },
        results: rows,
        cost: rows,
        params: { ...sp, limite },
      };
    }
    const body: any = await dataGet(upstream, sp);
    const results = Array.isArray(body) ? body.length : Array.isArray(body?.rows) ? body.rows.length : 1;
    return { body, results };
  });
  // O explorador espera {"erro": "..."}; converte o formato de erro da API.
  if (!res.ok && res.headers.get('content-type')?.includes('json')) {
    const j: any = await res.clone().json().catch(() => null);
    if (j?.error) {
      const out = NextResponse.json({ erro: j.error.message, code: j.error.code }, { status: res.status });
      res.headers.forEach((v, k) => {
        if (k.startsWith('x-')) out.headers.set(k, v);
      });
      return out;
    }
  }
  return res;
}
