import type { NextRequest } from 'next/server';
import { dataGet } from '@/lib/data';
import { corsPreflight } from '@/lib/http';
import { ApiFail, metered } from '@/lib/metered';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const OPTIONS = () => corsPreflight();

const TIPOS: Record<string, string> = {
  cnaes: '/api/ac/cnae',
  divisoes: '/api/ac/divisao',
  municipios: '/api/ac/municipio',
  naturezas: '/api/ac/natureza',
};

// GET /api/v1/referencias/{cnaes|divisoes|municipios|naturezas}?q= — tabelas de códigos. Grátis.
export async function GET(req: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  const { tipo } = await params;
  return metered(req, `GET /v1/referencias/${TIPOS[tipo] ? tipo : '{tipo}'}`, 'API', async () => {
    if (!TIPOS[tipo]) throw new ApiFail(404, 'not_found', `Tabela inexistente. Use: ${Object.keys(TIPOS).join(', ')}.`);
    const sp = new URL(req.url).searchParams;
    const q = (sp.get('q') ?? '').trim();
    if (!q) throw new ApiFail(400, 'invalid_filter', 'Informe "q" (parte do nome ou do código).');
    const rows = await dataGet<any[]>(TIPOS[tipo], { q, uf: sp.get('uf')?.toUpperCase() });
    const itens =
      tipo === 'cnaes'
        ? rows.map((r) => ({ codigo: String(r.codigo).padStart(7, '0'), descricao: r.descricao, divisao: r.divisao, secao: r.secao }))
        : rows;
    return { body: { tipo, q, itens }, results: itens.length };
  });
}
