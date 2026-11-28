import { NextResponse } from 'next/server';
import { corsPreflight, withCors } from '@/lib/http';
import { openapiDocument } from '@/lib/openapi';

export const dynamic = 'force-static';
export const OPTIONS = () => corsPreflight();

// GET /api/v1/openapi.json — especificação OpenAPI 3.1 (pública).
export function GET() {
  return withCors(NextResponse.json(openapiDocument()));
}
