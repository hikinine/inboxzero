import { MAX_PAGE_SIZE } from './env';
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
};

export function parseSearch(raw: Raw, { pagination = true }: { pagination?: boolean } = {}): ParsedSearch {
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

  const filtersOnly = Object.keys(echo).filter((k) => k !== 'situacao' && k !== 'ordem');
  if (!filtersOnly.length)
    throw new ApiFail(400, 'missing_filter', 'Informe "q" ou pelo menos um filtro (uf, municipio, cnae, porte…).');

  let page = 1;
  let perPage = 25;
  if (pagination) {
    page = Math.max(1, Math.floor(Number(raw.pagina ?? 1)) || 1);
    perPage = Math.floor(Number(raw.por_pagina ?? 25)) || 25;
    if (perPage < 1 || perPage > MAX_PAGE_SIZE)
      throw new ApiFail(400, 'invalid_filter', `"por_pagina" deve estar entre 1 e ${MAX_PAGE_SIZE}.`);
    if (page * perPage > 10_000)
      throw new ApiFail(400, 'page_out_of_range', 'A paginação vai até o registro 10.000. Refine os filtros para ir além.');
  }
  return { backend: b, echo, page, perPage };
}
