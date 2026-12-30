import { prisma } from './prisma';

// Leads já entregues a uma conta. Um lead é cobrado uma vez só: se ele voltar em outra busca
// (outro filtro, outra página, similares), sai de graça.

export async function deliveredSet(userId: string, cnpjs: string[]): Promise<Set<string>> {
  if (!cnpjs.length) return new Set();
  const rows = await prisma.deliveredLead.findMany({ where: { userId, cnpj: { in: cnpjs } }, select: { cnpj: true } });
  return new Set(rows.map((r) => r.cnpj));
}

export async function markDelivered(userId: string, cnpjs: string[]): Promise<void> {
  if (!cnpjs.length) return;
  await prisma.deliveredLead.createMany({ data: cnpjs.map((cnpj) => ({ userId, cnpj })), skipDuplicates: true });
}
