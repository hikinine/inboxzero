import type { NextRequest } from 'next/server';
import { corsPreflight } from '@/lib/http';
import { metered } from '@/lib/metered';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/me — conta, saldo e consumo dos últimos 30 dias. Gratuito.
export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/me', 'API', async (ctx) => {
    const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const [user, agg] = await Promise.all([
      prisma.user.findUnique({ where: { id: ctx.userId }, select: { email: true, name: true, credits: true, createdAt: true } }),
      prisma.apiRequest.aggregate({
        where: { userId: ctx.userId, createdAt: { gte: since } },
        _count: { _all: true },
        _sum: { credits: true, results: true },
      }),
    ]);
    return {
      body: {
        email: user?.email,
        nome: user?.name,
        creditos: user?.credits ?? 0,
        membro_desde: user?.createdAt,
        ultimos_30_dias: {
          requisicoes: agg._count._all,
          creditos_usados: agg._sum.credits ?? 0,
          registros_retornados: agg._sum.results ?? 0,
        },
      },
    };
  });
}
