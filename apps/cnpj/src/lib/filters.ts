import { createHash } from 'node:crypto';
import { MAX_CURSOR_PAGE_SIZE, MAX_EXCLUDED, MAX_PAGE_SIZE } from './env';
import { ApiFail } from './metered';
import { PORTES, SITUACOES } from './format';

// Filtros públicos de prospecção (nomes documentados em /docs) → parâmetros do backend.
// Aceita query string (GET) ou corpo JSON (POST); listas como "a,b" ou array.

type Raw = Record<string, unknown>;

const UFS = new Set('AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' '));
const SIT_BY_NAME = Object.fromEntries(Object.entries(SITUACOES).map(([k, v]) => [v, Number(k)]));
const PORTE_BY_NAME = Object.fromEntries(Object.entries(PORTES).map(([k, v]) => [v, Number(k)]));
export const ORDENS = ['relevancia', 'abertura_desc', 'abertura_asc', 'capital_desc', 'nome'] as const;

function list(v: unknown): string[] {
  if (v == null || v === '') return [];
  const arr = Array.isArray(v) ? v : String(v).split(',');
  return arr.map((x) => String(x).trim()).filter(Boolean);
}

function bool(v: unknown, field: string): boolean | undefined {
  if (v == null || v === '') return undefined;
  if (v === true || v === 'true' || v === '1' || v === 1) return true;
  if (v === false || v === 'false' || v === '0' || v === 0) return false;
  throw new ApiFail(400, 'invalid_filter', `"${field}" deve ser true ou false.`);
}

function date(v: unknown, field: string): string | undefined {
  if (v == null || v === '') return undefined;
  const s = String(v);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s)))
    throw new ApiFail(400, 'invalid_filter', `"${field}" deve ser uma data AAAA-MM-DD.`);
  return s;
}

function num(v: unknown, field: string): number | undefined {
  if (v == null || v === '') return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new ApiFail(400, 'invalid_filter', `"${field}" deve ser um número ≥ 0.`);
  return n;
}

function digitsList(v: unknown, field: string, len?: number): string[] {
  return list(v).map((x) => {
    const d = x.replace(/\D/g, '');
    if (!d || (len && d.length !== len)) throw new ApiFail(400, 'invalid_filter', `Valor inválido em "${field}": ${x}.`);
    return d;
  });
}

export type ParsedSearch = {
  backend: Record<string, string | number>;
  echo: Record<string, unknown>;
  page: number;
  perPage: number;
  /** varredura por cursor: `after` é a posição do último registro já entregue (0 = começo) */
  cursor: { after: number } | null;
  /** só devolver leads que a conta ainda não recebeu */
  ineditos: boolean;
  /** impressão digital dos filtros: um cursor só continua a mesma busca */
  hash: string;
};

// Campos que só tiram resultados: sozinhos não formam uma busca.
const NAO_CONTA = new Set(['situacao', 'ordem', 'incluir', 'excluir_cnpjs', 'somente_ineditos']);
export const INCLUIR = ['socios'] as const;

// Lista de CNPJs (14 dígitos) ou raízes (8) a deixar de fora — os que o cliente já tem.
export function excluded(v: unknown): string[] {
  const out = [...new Set(list(v).map((x) => x.replace(/\D/g, '')))];
  for (const d of out)
    if (d.length !== 14 && d.length !== 8)
      throw new ApiFail(400, 'invalid_filter', '"excluir_cnpjs" aceita CNPJs com 14 dígitos ou raízes com 8.');
  if (out.length > MAX_EXCLUDED)
    throw new ApiFail(400, 'invalid_filter', `"excluir_cnpjs" aceita até ${MAX_EXCLUDED} itens por requisição.`);
  return out;
}

export function included(v: unknown): string[] {
  const inc = list(v).map((x) => x.toLowerCase());
  for (const i of inc)
    if (!(INCLUIR as readonly string[]).includes(i))
      throw new ApiFail(400, 'invalid_filter', `"incluir" aceita: ${INCLUIR.join(', ')}.`);
  return inc;
}

// Cursor opaco: posição na varredura + impressão digital dos filtros e do mês da base.
export function encodeCursor(after: number, hash: string, base: string | null): string {
  return Buffer.from(JSON.stringify({ a: after, f: hash, b: base })).toString('base64url');
}

function decodeCursor(token: string): { a: number; f: string; b: string | null } {
  try {
    const c = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
    if (Number.isInteger(c.a) && c.a >= 0 && typeof c.f === 'string') return { a: c.a, f: c.f, b: c.b ?? null };
  } catch {
    /* cai no erro abaixo */
  }
  throw new ApiFail(400, 'invalid_cursor', 'Cursor inválido. Use "*" para começar e depois o "proximo_cursor" da resposta.');
}

export function parseSearch(
  raw: Raw,
  { pagination = true, base = null }: { pagination?: boolean; base?: string | null } = {},
): ParsedSearch {
  const b: Record<string, string | number> = {};
  const echo: Record<string, unknown> = {};

  const q = raw.q != null ? String(raw.q).trim() : '';
  if (q) {
    if (q.length > 120) throw new ApiFail(400, 'invalid_filter', '"q" aceita até 120 caracteres.');
    b.q = q;
    echo.q = q;
  }

  const ufs = list(raw.uf).map((u) => u.toUpperCase());
  for (const u of ufs) if (!UFS.has(u)) throw new ApiFail(400, 'invalid_filter', `UF inválida: ${u}.`);
  if (ufs.length) (b.uf = ufs.join(',')), (echo.uf = ufs);

  const mun = digitsList(raw.municipio, 'municipio');
  if (mun.length) (b.municipio = mun.join(',')), (echo.municipio = mun.map(Number));

  const cnae = digitsList(raw.cnae, 'cnae', 7);
  if (cnae.length) (b.cnae = cnae.map(Number).join(',')), (echo.cnae = cnae);
  if (bool(raw.cnae_secundario, 'cnae_secundario')) (b.cnae_sec = '1'), (echo.cnae_secundario = true);

  // exclusões: tiram do resultado quem tem estes valores
  const ufx = list(raw.uf_excluir).map((u) => u.toUpperCase());
  for (const u of ufx) if (!UFS.has(u)) throw new ApiFail(400, 'invalid_filter', `UF inválida em "uf_excluir": ${u}.`);
  if (ufx.length) (b.uf_x = ufx.join(',')), (echo.uf_excluir = ufx);
  const munx = digitsList(raw.municipio_excluir, 'municipio_excluir');
  if (munx.length) (b.municipio_x = munx.join(',')), (echo.municipio_excluir = munx.map(Number));
  const cnaex = digitsList(raw.cnae_excluir, 'cnae_excluir', 7);
  if (cnaex.length) (b.cnae_x = cnaex.map(Number).join(',')), (echo.cnae_excluir = cnaex);
  const divx = digitsList(raw.divisao_excluir, 'divisao_excluir', 2);
  if (divx.length) (b.divisao_x = divx.join(',')), (echo.divisao_excluir = divx);
  const secx = list(raw.secao_excluir).map((s) => s.toUpperCase());
  for (const s of secx) if (!/^[A-U]$/.test(s)) throw new ApiFail(400, 'invalid_filter', `Seção CNAE inválida em "secao_excluir": ${s}.`);
  if (secx.length) (b.secao_x = secx.join(',')), (echo.secao_excluir = secx);
  const natx = digitsList(raw.natureza_juridica_excluir, 'natureza_juridica_excluir', 4);
  if (natx.length) (b.natureza_x = natx.map(Number).join(',')), (echo.natureza_juridica_excluir = natx.map(Number));
  const portex = list(raw.porte_excluir).map((p) => {
    const code = /^\d$/.test(p) ? Number(p) : PORTE_BY_NAME[p.toUpperCase()];
    if (code == null || !(code in PORTES)) throw new ApiFail(400, 'invalid_filter', `Porte inválido em "porte_excluir": ${p}.`);
    return code;
  });
  if (portex.length) (b.porte_x = portex.join(',')), (echo.porte_excluir = portex.map((c) => PORTES[c]));
  const excl = excluded(raw.excluir_cnpjs);
  if (excl.length) (b.excluir = excl.join(',')), (echo.excluir_cnpjs = excl.length);

  const div = digitsList(raw.divisao, 'divisao', 2);
  if (div.length) (b.divisao = div.join(',')), (echo.divisao = div);
  const secao = list(raw.secao).map((s) => s.toUpperCase());
  for (const s of secao) if (!/^[A-U]$/.test(s)) throw new ApiFail(400, 'invalid_filter', `Seção CNAE inválida: ${s}.`);
  if (secao.length) (b.secao = secao.join(',')), (echo.secao = secao);

  const nat = digitsList(raw.natureza_juridica, 'natureza_juridica', 4);
  if (nat.length) (b.natureza = nat.map(Number).join(',')), (echo.natureza_juridica = nat.map(Number));

  const portes = list(raw.porte).map((p) => {
    const code = /^\d$/.test(p) ? Number(p) : PORTE_BY_NAME[p.toUpperCase()];
    if (code == null || !(code in PORTES)) throw new ApiFail(400, 'invalid_filter', `Porte inválido: ${p}.`);
    return code;
  });
  if (portes.length) (b.porte = portes.join(',')), (echo.porte = portes.map((c) => PORTES[c]));

  const sits = list(raw.situacao ?? 'ATIVA').map((s) => s.toUpperCase());
  if (sits.includes('TODAS')) (b.situacao = 'todas'), (echo.situacao = 'TODAS');
  else {
    const codes = sits.map((s) => {
      const code = /^\d$/.test(s) ? Number(s) : SIT_BY_NAME[s];
      if (code == null || !(code in SITUACOES)) throw new ApiFail(400, 'invalid_filter', `Situação inválida: ${s}.`);
      return code;
    });
    b.situacao = codes.join(',');
    echo.situacao = codes.map((c) => SITUACOES[c]);
  }

  const simples = bool(raw.simples, 'simples');
  if (simples !== undefined) (b.simples = simples ? 'S' : 'N'), (echo.simples = simples);
  const mei = bool(raw.mei, 'mei');
  if (mei !== undefined) (b.mei = mei ? 'S' : 'N'), (echo.mei = mei);
  const matriz = bool(raw.matriz, 'matriz');
  if (matriz !== undefined) (b.matriz = matriz ? '1' : '2'), (echo.matriz = matriz);

  const ab1 = date(raw.abertura_de, 'abertura_de');
  if (ab1) (b.abertura_de = ab1), (echo.abertura_de = ab1);
  const ab2 = date(raw.abertura_ate, 'abertura_ate');
  if (ab2) (b.abertura_ate = ab2), (echo.abertura_ate = ab2);
  const c1 = num(raw.capital_min, 'capital_min');
  if (c1 !== undefined) (b.capital_min = c1), (echo.capital_min = c1);
  const c2 = num(raw.capital_max, 'capital_max');
  if (c2 !== undefined) (b.capital_max = c2), (echo.capital_max = c2);

  if (bool(raw.com_email, 'com_email')) (b.com_email = '1'), (echo.com_email = true);
  if (bool(raw.com_telefone, 'com_telefone')) (b.com_telefone = '1'), (echo.com_telefone = true);
  if (bool(raw.com_celular, 'com_celular')) (b.com_celular = '1'), (echo.com_celular = true);
  if (bool(raw.email_proprio, 'email_proprio')) (b.email_proprio = '1'), (echo.email_proprio = true);
  const s1 = num(raw.socios_min, 'socios_min');
  if (s1 !== undefined) (b.socios_min = Math.floor(s1)), (echo.socios_min = Math.floor(s1));
  const s2 = num(raw.socios_max, 'socios_max');
  if (s2 !== undefined) (b.socios_max = Math.floor(s2)), (echo.socios_max = Math.floor(s2));
  const sd1 = date(raw.situacao_desde, 'situacao_desde');
  if (sd1) (b.situacao_de = sd1), (echo.situacao_desde = sd1);
  const sd2 = date(raw.situacao_ate, 'situacao_ate');
  if (sd2) (b.situacao_ate = sd2), (echo.situacao_ate = sd2);

  if (raw.bairro) {
    const s = String(raw.bairro).trim().slice(0, 80);
    if (s) (b.bairro = s), (echo.bairro = s);
  }
  if (raw.cep) {
    const d = String(raw.cep).replace(/\D/g, '');
    if (d.length < 2 || d.length > 8) throw new ApiFail(400, 'invalid_filter', '"cep" aceita de 2 a 8 dígitos (prefixo).');
    b.cep = d;
    echo.cep = d;
  }

  // compliance: sanções vigentes da CGU e Dívida Ativa da União (PGFN), pela raiz do CNPJ
  for (const [field, key] of [['sancoes', 'sancoes'], ['divida_ativa', 'divida']] as const) {
    if (raw[field] == null || raw[field] === '') continue;
    const v = String(raw[field]).toLowerCase();
    if (v !== 'sem' && v !== 'com') throw new ApiFail(400, 'invalid_filter', `"${field}" deve ser "sem" ou "com".`);
    b[key] = v;
    echo[field] = v;
  }
  const d1 = num(raw.divida_ativa_min, 'divida_ativa_min');
  if (d1 !== undefined) (b.divida_min = d1), (echo.divida_ativa_min = d1);
  const d2 = num(raw.divida_ativa_max, 'divida_ativa_max');
  if (d2 !== undefined) (b.divida_max = d2), (echo.divida_ativa_max = d2);
  if (b.divida === 'sem' && (d1 !== undefined || d2 !== undefined))
    throw new ApiFail(400, 'invalid_filter', '"divida_ativa_min/max" não combinam com divida_ativa="sem".');

  if (raw.ordem) {
    const o = String(raw.ordem);
    if (!(ORDENS as readonly string[]).includes(o))
      throw new ApiFail(400, 'invalid_filter', `"ordem" deve ser um de: ${ORDENS.join(', ')}.`);
    b.ordem = o;
    echo.ordem = o;
  }

  const filtersOnly = Object.keys(echo).filter((k) => !NAO_CONTA.has(k) && !k.endsWith('_excluir'));
  if (!filtersOnly.length)
    throw new ApiFail(400, 'missing_filter', 'Informe "q" ou pelo menos um filtro (uf, municipio, cnae, porte…).');

  // a impressão digital cobre só o que define o conjunto de resultados (não a página nem os extras)
  const hash = createHash('sha256').update(JSON.stringify(Object.entries(b).sort())).digest('base64url').slice(0, 16);

  const inc = included(raw.incluir);
  if (inc.includes('socios')) b.socios = '1';
  if (inc.length) echo.incluir = inc;
  const ineditos = bool(raw.somente_ineditos, 'somente_ineditos') === true;
  if (ineditos) echo.somente_ineditos = true;

  let page = 1;
  let perPage = 25;
  let cursor: ParsedSearch['cursor'] = null;
  const token = raw.cursor == null ? '' : String(raw.cursor).trim();
  if (pagination && token) {
    // varredura: sem teto de 10 mil, sempre na ordem interna da base
    if (b.ordem) throw new ApiFail(400, 'invalid_filter', '"ordem" não combina com "cursor": a varredura tem ordem própria.');
    if (token === '*') cursor = { after: 0 };
    else {
      const c = decodeCursor(token);
      if (c.f !== hash)
        throw new ApiFail(400, 'cursor_mismatch', 'Este cursor é de outra busca. Mantenha os mesmos filtros, ou recomece com cursor="*".');
      if (c.b !== base)
        throw new ApiFail(409, 'cursor_expired', 'A base foi atualizada desde o início desta varredura. Recomece com cursor="*".', { base });
      cursor = { after: c.a };
    }
    perPage = Math.floor(Number(raw.por_pagina ?? 100)) || 100;
    if (perPage < 1 || perPage > MAX_CURSOR_PAGE_SIZE)
      throw new ApiFail(400, 'invalid_filter', `Com "cursor", "por_pagina" deve estar entre 1 e ${MAX_CURSOR_PAGE_SIZE}.`);
  } else if (pagination) {
    page = Math.max(1, Math.floor(Number(raw.pagina ?? 1)) || 1);
    perPage = Math.floor(Number(raw.por_pagina ?? 25)) || 25;
    if (perPage < 1 || perPage > MAX_PAGE_SIZE)
      throw new ApiFail(400, 'invalid_filter', `"por_pagina" deve estar entre 1 e ${MAX_PAGE_SIZE} (até ${MAX_CURSOR_PAGE_SIZE} com "cursor").`);
    if (page * perPage > 10_000)
      throw new ApiFail(400, 'page_out_of_range', 'A paginação por número vai até o registro 10.000. Para ir além, use "cursor".');
  }
  return { backend: b, echo, page, perPage, cursor, ineditos, hash };
}

// Filtros aceitos na busca de similares (o CNAE e a região vêm da empresa de referência).
export function parseSimilar(raw: Raw) {
  const b: Record<string, string | number> = {};
  const echo: Record<string, unknown> = {};
  const escopo = raw.escopo == null || raw.escopo === '' ? 'uf' : String(raw.escopo).toLowerCase();
  if (!['municipio', 'uf', 'brasil'].includes(escopo))
    throw new ApiFail(400, 'invalid_filter', '"escopo" deve ser municipio, uf ou brasil.');
  b.escopo = escopo;
  echo.escopo = escopo;
  for (const k of ['com_email', 'com_telefone', 'com_celular', 'email_proprio'] as const)
    if (bool(raw[k], k)) (b[k] = '1'), (echo[k] = true);
  const simples = bool(raw.simples, 'simples');
  if (simples !== undefined) (b.simples = simples ? 'S' : 'N'), (echo.simples = simples);
  const mei = bool(raw.mei, 'mei');
  if (mei !== undefined) (b.mei = mei ? 'S' : 'N'), (echo.mei = mei);
  const matriz = bool(raw.matriz, 'matriz');
  if (matriz !== undefined) (b.matriz = matriz ? '1' : '2'), (echo.matriz = matriz);
  const excl = excluded(raw.excluir_cnpjs);
  if (excl.length) (b.excluir = excl.join(',')), (echo.excluir_cnpjs = excl.length);
  const inc = included(raw.incluir);
  if (inc.includes('socios')) b.socios = '1';
  if (inc.length) echo.incluir = inc;
  const ineditos = bool(raw.somente_ineditos, 'somente_ineditos') === true;
  if (ineditos) echo.somente_ineditos = true;
  const page = Math.max(1, Math.floor(Number(raw.pagina ?? 1)) || 1);
  const perPage = Math.floor(Number(raw.por_pagina ?? 25)) || 25;
  if (perPage < 1 || perPage > MAX_PAGE_SIZE)
    throw new ApiFail(400, 'invalid_filter', `"por_pagina" deve estar entre 1 e ${MAX_PAGE_SIZE}.`);
  if (page * perPage > 10_000) throw new ApiFail(400, 'page_out_of_range', 'A lista de similares vai até o registro 10.000.');
  return { backend: b, echo, page, perPage, ineditos };
}
