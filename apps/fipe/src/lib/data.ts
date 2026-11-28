import { DATA_API_TOKEN, DATA_API_URL } from './env';

// Cliente do backend de dados (servidor Python na VM). Só o servidor Next fala com ele.

export class DataError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Params = Record<string, string | number | boolean | null | undefined>;

export function toQuery(params: Params): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || v === false) continue;
    qs.set(k, v === true ? '1' : String(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export async function dataFetch(path: string, params: Params = {}, timeoutMs = 45_000): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(`${DATA_API_URL}${path}${toQuery(params)}`, {
      headers: { 'X-Internal-Token': DATA_API_TOKEN },
      signal: ctrl.signal,
      cache: 'no-store',
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new DataError(504, 'A consulta demorou demais. Refine os filtros.');
    throw new DataError(503, 'Base de dados indisponível no momento. Tente de novo em instantes.');
  } finally {
    clearTimeout(t);
  }
}

// GET JSON; erros do backend ({"erro": "..."}) viram DataError com o mesmo status.
export async function dataGet<T = any>(path: string, params: Params = {}): Promise<T> {
  const res = await dataFetch(path, params);
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    /* corpo não-JSON */
  }
  if (!res.ok) {
    const msg = body?.erro ?? `Erro ${res.status} na base de dados.`;
    const status = res.status === 500 && /demorou demais/.test(msg) ? 504 : res.status === 401 ? 503 : res.status;
    throw new DataError(status, msg);
  }
  return body as T;
}

// Código FIPE no formato 000000-0 (aceita sem traço). null se inválido.
export function normCodigoFipe(c: string | null | undefined): string | null {
  const d = (c ?? '').replace(/\D/g, '');
  return d.length === 7 ? `${d.slice(0, 6)}-${d[6]}` : null;
}
