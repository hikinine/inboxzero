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
    const qs = toQuery(params);
    // listas longas (ex.: excluir_cnpjs) não cabem na URL: vão como JSON num POST para a mesma rota
    if (qs.length > 3000) {
      const body = Object.fromEntries(new URLSearchParams(qs.slice(1)).entries());
      return await fetch(`${DATA_API_URL}${path}`, {
        method: 'POST',
        headers: { 'X-Internal-Token': DATA_API_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
        cache: 'no-store',
      });
    }
    return await fetch(`${DATA_API_URL}${path}${qs}`, {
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

// Mês da base da Receita em uso (ex.: "2026-12"). Muda quando a carga mensal é publicada: bom gatilho
// para o cliente refazer uma varredura. Em cache por 30 minutos; null se o backend não responder.
let baseCache: { at: number; value: string | null } | null = null;
export async function baseRelease(): Promise<string | null> {
  if (baseCache && Date.now() - baseCache.at < 30 * 60_000) return baseCache.value;
  let value: string | null = null;
  try {
    const m = await dataGet<{ release?: string }>('/api/meta');
    value = /\d{4}-\d{2}/.exec(m.release ?? '')?.[0] ?? null;
  } catch {
    return baseCache?.value ?? null;
  }
  baseCache = { at: Date.now(), value };
  return value;
}

export function onlyDigits(s: string | null | undefined): string {
  return (s ?? '').replace(/\D/g, '');
}

// Valida os dígitos verificadores de um CNPJ de 14 dígitos.
export function isValidCnpj(cnpj: string): boolean {
  const d = onlyDigits(cnpj);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const calc = (len: number) => {
    const w = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = w.reduce((acc, wi, i) => acc + Number(d[i]) * wi, 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}
