import { ApiFail } from './metered';
import { tipoParam } from './format';

// Validações comuns das rotas v1.

export function requireTipo(sp: URLSearchParams): string {
  const t = tipoParam(sp.get('tipo'));
  if (!t) throw new ApiFail(400, 'invalid_tipo', 'Informe "tipo": carros, motos ou caminhoes.');
  return t;
}

export function optInt(v: unknown, field: string): number | undefined {
  if (v == null || v === '') return undefined;
  const n = Number(v);
  if (!Number.isInteger(n)) throw new ApiFail(400, 'invalid_param', `"${field}" deve ser um número inteiro.`);
  return n;
}

// "0km"/"zero" → 32000, como a FIPE codifica o zero quilômetro.
export function anoParam(v: unknown): number | undefined {
  if (v == null || v === '') return undefined;
  const s = String(v).toLowerCase();
  if (s === '0km' || s === 'zero' || s === 'zero_km') return 32000;
  return optInt(v, 'ano_modelo');
}
