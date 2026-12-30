import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { parseSearch } from '@/lib/filters';
import { PORTES } from '@/lib/format';
import { corsPreflight } from '@/lib/http';
import { readInput } from '@/lib/input';
import { ApiFail, metered, type Ctx } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const OPTIONS = () => corsPreflight();

// nome público do agrupamento → coluna do backend
const POR: Record<string, string> = {
  uf: 'uf',
  municipio: 'municipio',
  cnae: 'cnae',
  divisao: 'divisao',
  secao: 'secao',
  porte: 'porte',
  natureza_juridica: 'natureza',
  ano_abertura: 'ano_abertura',
  mei: 'mei',
  simples: 'simples',
  matriz: 'matriz',
  com_email: 'com_email',
  com_telefone: 'com_telefone',
  com_celular: 'com_celular',
  email_proprio: 'email_proprio',
};

// Tamanho de um segmento quebrado por uma dimensão (UF, cidade, CNAE, porte…) — grátis.
// Serve para achar onde está o mercado antes de gastar créditos com a lista.
async function handle(req: NextRequest, _ctx: Ctx) {
  const input = await readInput(req);
  const s = parseSearch(input, { pagination: false });
  const por = String(input.por ?? 'uf');
  if (!POR[por]) throw new ApiFail(400, 'invalid_filter', `"por" deve ser um de: ${Object.keys(POR).join(', ')}.`);
  const limite = Math.floor(Number(input.limite ?? 50)) || 50;
  if (limite < 1 || limite > 500) throw new ApiFail(400, 'invalid_filter', '"limite" deve estar entre 1 e 500.');
  const r = await dataGet<{ total: number; grupos: number; rows: any[] }>('/api/agregado', { ...s.backend, por: POR[por], limite });
  const grupos = r.rows.map((g) => ({
    chave: por === 'porte' ? (PORTES[g.k] ?? null) : por === 'cnae' && g.k != null ? String(g.k).padStart(7, '0') : g.k,
    descricao: g.descricao ?? null,
    ...(por === 'municipio' ? { uf: g.uf ?? null } : {}),
    total: g.n,
  }));
  return {
    body: { filtros: s.echo, por, total: r.total, grupos_total: r.grupos, grupos },
    results: grupos.length,
    params: { ...s.echo, por, limite },
  };
}

export async function GET(req: NextRequest) {
  return metered(req, 'GET /v1/prospeccao/agregado', 'API', (ctx) => handle(req, ctx));
}
export async function POST(req: NextRequest) {
  return metered(req, 'POST /v1/prospeccao/agregado', 'API', (ctx) => handle(req, ctx));
}
