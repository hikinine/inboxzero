import { NextResponse } from 'next/server';
import { dataGet } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

let cache: { at: number; body: unknown } | null = null;

// GET /api/status — progresso do backfill (público, cache de 15 s). Alimenta a página /status.
export async function GET() {
  if (!cache || Date.now() - cache.at > 15_000) {
    try {
      cache = { at: Date.now(), body: await dataGet('/api/stats') };
    } catch (e: any) {
      return NextResponse.json({ ready: false, erro: e.message }, { status: 503 });
    }
  }
  return NextResponse.json(cache.body, { headers: { 'Cache-Control': 'no-store' } });
}
