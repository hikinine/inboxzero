import { deliveredSet, markDelivered } from './delivered';
import { leadFromRow } from './format';

// Monta os leads de uma resposta: marca quem a conta já recebeu (não é cobrado de novo) e registra os inéditos.

export type LeadOut = ReturnType<typeof leadFromRow> & { ja_entregue: boolean };

export function withDelivered(rows: any[], seen: Set<string>): LeadOut[] {
  return rows.map((r) => ({ ...leadFromRow(r), ja_entregue: seen.has(r.cnpj) }));
}

/** Registra os inéditos como entregues e devolve quantos créditos a página custa. */
export async function chargeLeads(userId: string, leads: LeadOut[]): Promise<number> {
  const novos = leads.filter((l) => !l.ja_entregue).map((l) => l.cnpj);
  await markDelivered(userId, novos);
  return novos.length;
}

export { deliveredSet };
