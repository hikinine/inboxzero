import { randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import type { RequestSource } from '@prisma/client';
import { authenticateApiKey, extractApiKey } from './apikey';
import { getSessionUser } from './auth';
import { DataError } from './data';
import { RATE_LIMIT_PER_MIN } from './env';
import { CORS_HEADERS, requestMeta } from './http';
import { prisma } from './prisma';
import { rateLimit } from './ratelimit';

// Toda requisição de dados passa por aqui: autentica (API key ou sessão), limita taxa, executa,
// debita créditos e grava uma linha em api_requests — com ou sem erro. É a trilha de auditoria da API.

export class ApiFail extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export type Ctx = {
  req: NextRequest;
  requestId: string;
  userId: string;
  apiKeyId: string | null;
  source: RequestSource;
  /** saldo no início da requisição */
  credits: number;
};

export type Outcome = {
  body: unknown;
  /** registros devolvidos (para a auditoria) */
  results?: number;
  /** créditos a debitar */
  cost?: number;
  /** parâmetros a registrar na auditoria */
  params?: Record<string, unknown>;
  /** resposta crua (ex.: CSV) no lugar de JSON */
  raw?: { body: BodyInit; contentType: string; filename?: string };
};

function newRequestId(): string {
  return `req_${randomBytes(12).toString('base64url')}`;
}

async function debit(userId: string, cost: number, requestId: string): Promise<number> {
  if (cost <= 0) {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { credits: true } });
    return u?.credits ?? 0;
  }
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ credits: number }[]>`
      update users set credits = greatest(credits - ${cost}, 0), "updatedAt" = now()
      where id = ${userId} returning credits`;
    const after = rows[0]?.credits ?? 0;
    await tx.creditLedger.create({
      data: { userId, delta: -cost, balanceAfter: after, reason: 'usage', refType: 'api_request', refId: requestId },
    });
    return after;
  });
}

function paramsFromUrl(req: NextRequest): Record<string, string> {
  const u = new URL(req.url);
  return { ...Object.fromEntries(u.searchParams.entries()), _path: u.pathname };
}

type Auth = { userId: string; apiKeyId: string | null; credits: number };

async function authenticate(req: NextRequest, source: RequestSource): Promise<Auth> {
  if (source === 'EXPLORER') {
    const user = await getSessionUser();
    if (!user) throw new ApiFail(401, 'unauthorized', 'Faça login para usar o explorador.');
    return { userId: user.id, apiKeyId: null, credits: user.credits };
  }
  const key = extractApiKey(req);
  if (!key) throw new ApiFail(401, 'missing_api_key', 'Envie a API key em Authorization: Bearer <chave> ou no header x-api-key.');
  const auth = await authenticateApiKey(key);
  if (!auth) throw new ApiFail(401, 'invalid_api_key', 'API key inválida ou revogada.');
  return { userId: auth.user.id, apiKeyId: auth.apiKeyId, credits: auth.user.credits };
}

export async function metered(
  req: NextRequest,
  endpoint: string,
  source: RequestSource,
  handler: (ctx: Ctx) => Promise<Outcome>,
): Promise<NextResponse> {
  const t0 = Date.now();
  const requestId = newRequestId();
  const meta = requestMeta(req);
  const headers: Record<string, string> = { 'X-Request-Id': requestId, ...(source === 'API' ? CORS_HEADERS : {}) };

  let auth: Auth | null = null;
  let status = 200;
  let errorCode: string | null = null;
  let results = 0;
  let cost = 0;
  let params: Record<string, unknown> | undefined = paramsFromUrl(req);
  let res: NextResponse;

  try {
    auth = await authenticate(req, source);

    const rl = rateLimit(`${source}:${auth.apiKeyId ?? auth.userId}`, RATE_LIMIT_PER_MIN, 60_000);
    headers['X-RateLimit-Limit'] = String(RATE_LIMIT_PER_MIN);
    headers['X-RateLimit-Remaining'] = String(rl.remaining);
    headers['X-RateLimit-Reset'] = String(Math.ceil(rl.resetAt / 1000));
    if (!rl.ok) {
      headers['Retry-After'] = String(Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000)));
      throw new ApiFail(429, 'rate_limited', `Limite de ${RATE_LIMIT_PER_MIN} requisições por minuto atingido.`);
    }

    const out = await handler({ req, requestId, userId: auth.userId, apiKeyId: auth.apiKeyId, source, credits: auth.credits });
    results = out.results ?? 0;
    cost = Math.max(0, Math.min(out.cost ?? 0, auth.credits));
    if (out.params) params = out.params;

    const remaining = await debit(auth.userId, cost, requestId);
    headers['X-Credits-Used'] = String(cost);
    headers['X-Credits-Remaining'] = String(remaining);

    if (out.raw) {
      res = new NextResponse(out.raw.body, {
        status: 200,
        headers: {
          'Content-Type': out.raw.contentType,
          ...(out.raw.filename ? { 'Content-Disposition': `attachment; filename="${out.raw.filename}"` } : {}),
        },
      });
    } else {
      res = NextResponse.json(out.body);
    }
  } catch (e) {
    let fail: ApiFail;
    if (e instanceof ApiFail) fail = e;
    else if (e instanceof DataError)
      fail = new ApiFail(
        e.status,
        e.status === 404 ? 'not_found' : e.status === 504 ? 'timeout' : e.status >= 500 ? 'upstream_unavailable' : 'invalid_request',
        e.message,
      );
    else {
      console.error(`[${requestId}]`, e);
      fail = new ApiFail(500, 'internal_error', 'Erro interno. Informe o X-Request-Id ao suporte.');
    }
    status = fail.status;
    errorCode = fail.code;
    res = NextResponse.json({ error: { code: fail.code, message: fail.message, request_id: requestId, ...fail.extra } }, { status });
  }

  for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);

  if (auth) {
    prisma.apiRequest
      .create({
        data: {
          id: requestId,
          userId: auth.userId,
          apiKeyId: auth.apiKeyId,
          source,
          method: req.method,
          endpoint,
          params: params as any,
          status,
          errorCode,
          results,
          credits: cost,
          durationMs: Date.now() - t0,
          ip: meta.ip,
          userAgent: meta.userAgent?.slice(0, 300) ?? null,
        },
      })
      .catch((err) => console.error('[audit] api_request', err));
  }
  return res;
}

// Garante saldo mínimo antes de uma operação paga.
export function requireCredits(ctx: Ctx, min = 1) {
  if (ctx.credits < min)
    throw new ApiFail(402, 'insufficient_credits', 'Créditos insuficientes.', { credits: ctx.credits, required: min });
}
