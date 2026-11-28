import type { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { apiError, json } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/requests?cursor=&q=&source=&erros=1 — requisições da conta para o painel (sessão).
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'unauthorized', 'Faça login.');
  const sp = new URL(req.url).searchParams;
  const cursor = sp.get('cursor');
  const where: any = { userId: user.id };
  if (sp.get('source') === 'API' || sp.get('source') === 'EXPLORER') where.source = sp.get('source');
  if (sp.get('q')) where.endpoint = { contains: sp.get('q'), mode: 'insensitive' };
  if (sp.get('erros') === '1') where.status = { gte: 400 };
  const take = 50;
  const rows = await prisma.apiRequest.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      createdAt: true,
      source: true,
      method: true,
      endpoint: true,
      params: true,
      status: true,
      errorCode: true,
      results: true,
      credits: true,
      durationMs: true,
      ip: true,
      userAgent: true,
      apiKey: { select: { name: true, prefix: true } },
    },
  });
  const more = rows.length > take;
  const items = more ? rows.slice(0, take) : rows;
  return json({ items, nextCursor: more ? items[items.length - 1].id : null });
}
