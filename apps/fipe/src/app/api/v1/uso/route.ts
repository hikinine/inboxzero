import type { NextRequest } from 'next/server';
import { corsPreflight } from '@/lib/http';
import { ApiFail, metered } from '@/lib/metered';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/uso — trilha de auditoria das suas requisições (todas as chaves). Grátis.
export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/uso', 'API', async (ctx) => {
    const sp = new URL(req.url).searchParams;
    const where: any = { userId: ctx.userId };
    const desde = sp.get('desde');
    const ate = sp.get('ate');
    if (desde || ate) {
      where.createdAt = {};
      for (const [k, v] of [['gte', desde], ['lte', ate]] as const) {
        if (!v) continue;
        const d = new Date(v);
        if (Number.isNaN(d.getTime())) throw new ApiFail(400, 'invalid_filter', `Data inválida: ${v}.`);
        where.createdAt[k] = d;
      }
    }
    if (sp.get('endpoint')) where.endpoint = { contains: sp.get('endpoint') };
    if (sp.get('status')) where.status = Number(sp.get('status'));
    if (sp.get('chave')) where.apiKey = { prefix: sp.get('chave') };
    const limite = Math.min(Math.max(Number(sp.get('limite') ?? 50) || 50, 1), 200);
    const cursor = sp.get('cursor');
    const rows = await prisma.apiRequest.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limite + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true, createdAt: true, source: true, method: true, endpoint: true, params: true, status: true,
        errorCode: true, results: true, credits: true, durationMs: true, ip: true,
        apiKey: { select: { name: true, prefix: true } },
      },
    });
    const more = rows.length > limite;
    const itens = (more ? rows.slice(0, limite) : rows).map((r) => ({
      request_id: r.id,
      data: r.createdAt,
      origem: r.source,
      chave: r.apiKey ? { nome: r.apiKey.name, prefixo: r.apiKey.prefix } : null,
      metodo: r.method,
      endpoint: r.endpoint,
      parametros: r.params,
      status: r.status,
      erro: r.errorCode,
      registros: r.results,
      creditos: r.credits,
      duracao_ms: r.durationMs,
      ip: r.ip,
    }));
    return { body: { itens, proximo_cursor: more ? itens[itens.length - 1].request_id : null } };
  });
}
