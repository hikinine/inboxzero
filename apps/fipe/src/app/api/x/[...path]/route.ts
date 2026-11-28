import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { dataGet } from '@/lib/data';
import { metered } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Proxy da Consulta web (sessão). Navegar no catálogo e ver preços pelo painel é grátis; preço,
// histórico e busca entram na auditoria como EXPLORER (custo 0).
const QUIET = new Set(['referencias', 'marcas', 'modelos', 'anos']);
const LOGGED = new Set(['preco', 'historico', 'busca']);

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const [head, ...rest] = (await params).path;
  if (rest.length || (!QUIET.has(head) && !LOGGED.has(head))) return NextResponse.json({ erro: 'rota inexistente' }, { status: 404 });
  const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
  if (QUIET.has(head)) {
    if (!(await getSessionUser())) return NextResponse.json({ erro: 'Faça login.' }, { status: 401 });
    try {
      return NextResponse.json(await dataGet(`/api/data/${head}`, sp));
    } catch (e: any) {
      return NextResponse.json({ erro: e.message }, { status: e.status ?? 500 });
    }
  }
  return metered(req, `CONSULTA /x/${head}`, 'EXPLORER', async () => {
    const body: any = await dataGet(`/api/data/${head}`, sp);
    return { body, results: body?.itens?.length ?? body?.serie?.length ?? 1 };
  });
}
