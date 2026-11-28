import { getSessionUser } from '@/lib/auth';
import { apiError, json } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/stats — números do painel: saldo, chaves e consumo diário dos últimos 30 dias.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'unauthorized', 'Faça login.');
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const [fresh, activeKeys, agg, daily] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { credits: true } }),
    prisma.apiKey.count({ where: { userId: user.id, revokedAt: null } }),
    prisma.apiRequest.aggregate({
      where: { userId: user.id, createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { credits: true, results: true },
    }),
    prisma.$queryRaw<{ dia: Date; requisicoes: bigint; creditos: bigint }[]>`
      select date_trunc('day', "createdAt") dia, count(*) requisicoes, coalesce(sum(credits), 0) creditos
      from api_requests where "userId" = ${user.id} and "createdAt" >= ${since}
      group by 1 order by 1`,
  ]);
  return json({
    credits: fresh?.credits ?? 0,
    activeKeys,
    requests30d: agg._count._all,
    credits30d: agg._sum.credits ?? 0,
    results30d: agg._sum.results ?? 0,
    daily: daily.map((d) => ({ dia: d.dia, requisicoes: Number(d.requisicoes), creditos: Number(d.creditos) })),
  });
}
