import type { NextRequest } from 'next/server';
import { ApiFail } from './metered';

// Junta query string e (em POST) o corpo JSON — o corpo vence.
export async function readInput(req: NextRequest): Promise<Record<string, unknown>> {
  const q: Record<string, unknown> = Object.fromEntries(new URL(req.url).searchParams.entries());
  if (req.method !== 'POST') return q;
  let body: unknown;
  try {
    const text = await req.text();
    body = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiFail(400, 'invalid_json', 'Corpo JSON inválido.');
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body))
    throw new ApiFail(400, 'invalid_json', 'O corpo deve ser um objeto JSON.');
  return { ...q, ...(body as Record<string, unknown>) };
}
