import type { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { apiError, json } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/ledger?cursor= — livro-razão de créditos (sessão).
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, 'unauthorized', 'Faça login.');
  const cursor = new URL(req.url).searchParams.get('cursor');
  const take = 50;
  const rows = await prisma.creditLedger.findMany({
    where: { userId: user.id },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  const more = rows.length > take;
  const items = more ? rows.slice(0, take) : rows;
  return json({ items, nextCursor: more ? items[items.length - 1].id : null });
}
