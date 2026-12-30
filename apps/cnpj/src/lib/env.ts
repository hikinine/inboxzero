// Configuração central lida do ambiente.

export const AUTH_SECRET = process.env.AUTH_SECRET ?? '';

export const SIGNUP_BONUS_CREDITS = Number.parseInt(process.env.SIGNUP_BONUS_CREDITS ?? '1000', 10) || 1000;

// Backend de dados (Python na VM, pelo túnel SSH).
export const DATA_API_URL = (process.env.DATA_API_URL ?? 'http://localhost:8091').replace(/\/$/, '');
export const DATA_API_TOKEN = process.env.DATA_API_TOKEN ?? '';

// Limites da API pública.
export const MAX_PAGE_SIZE = 100; // registros por página na prospecção (paginação por número)
export const MAX_CURSOR_PAGE_SIZE = 1000; // registros por página na varredura por cursor
export const MAX_EXCLUDED = 5000; // CNPJs em excluir_cnpjs
export const SHARED_EMAIL_MIN = 5; // e-mail usado por N+ empresas diferentes = provável contador
export const MAX_BATCH = 100; // CNPJs por lote de enriquecimento
export const RATE_LIMIT_PER_MIN = Number.parseInt(process.env.RATE_LIMIT_PER_MIN ?? '120', 10) || 120;
export const EXPORT_MAX_ROWS = 5000; // CSV do explorador

export function requireAuthSecret(): string {
  if (!AUTH_SECRET) throw new Error('AUTH_SECRET não configurado — defina no ambiente.');
  return AUTH_SECRET;
}
