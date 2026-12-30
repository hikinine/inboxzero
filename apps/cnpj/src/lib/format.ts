// Converte os registros crus da Receita (backend) no formato público e estável da API v1.

export const SITUACOES: Record<number, string> = { 1: 'NULA', 2: 'ATIVA', 3: 'SUSPENSA', 4: 'INAPTA', 8: 'BAIXADA' };
export const PORTES: Record<number, string> = { 0: 'NAO_INFORMADO', 1: 'MICRO_EMPRESA', 3: 'EMPRESA_PEQUENO_PORTE', 5: 'DEMAIS' };
export const TIPO_SOCIO: Record<number, string> = { 1: 'PESSOA_JURIDICA', 2: 'PESSOA_FISICA', 3: 'ESTRANGEIRO' };
export const FAIXA_ETARIA: Record<number, string> = {
  0: 'NAO_SE_APLICA',
  1: '0-12',
  2: '13-20',
  3: '21-30',
  4: '31-40',
  5: '41-50',
  6: '51-60',
  7: '61-70',
  8: '71-80',
  9: '80+',
};

export function formatCnpj(c: string): string {
  return c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : c;
}

export type Telefone = { numero: string; tipo: 'celular' | 'fixo' };

// A Receita guarda o telefone com 8 dígitos. Começando em 6–9 é celular: devolvemos já com o nono dígito.
function telefone(ddd?: string | null, num?: string | null): Telefone | null {
  const d = (ddd ?? '').replace(/\D/g, '').replace(/^0+/, '');
  const n = (num ?? '').replace(/\D/g, '');
  if (!d || !n || /^0+$/.test(n)) return null;
  if (/^9[6-9]\d{7}$/.test(n)) return { numero: `+55${d}${n}`, tipo: 'celular' };
  if (/^[6-9]\d{7}$/.test(n)) return { numero: `+55${d}9${n}`, tipo: 'celular' };
  return { numero: `+55${d}${n}`, tipo: 'fixo' };
}

function phone(ddd?: string | null, num?: string | null): string | null {
  return telefone(ddd, num)?.numero ?? null;
}

function telefones(e: any): Telefone[] {
  const out = [telefone(e.ddd_1, e.telefone_1), telefone(e.ddd_2, e.telefone_2)].filter((t): t is Telefone => !!t);
  return out.filter((t, i) => out.findIndex((x) => x.numero === t.numero) === i);
}

// `email_empresas` vem do backend: quantas empresas diferentes usam o mesmo e-mail (0 = menos de 5).
function emailInfo(r: any) {
  const n: number | null = r.email && r.email_empresas != null ? Number(r.email_empresas) : null;
  return {
    email: r.email ? String(r.email).toLowerCase() : null,
    email_proprio: n == null ? null : n === 0,
    email_compartilhado_com: n ? n : null,
  };
}

function socioResumo(s: any) {
  return {
    nome: s.nome_socio,
    tipo: TIPO_SOCIO[s.identificador_socio] ?? null,
    documento: s.cnpj_cpf_socio ?? null,
    qualificacao: s.qualificacao_descricao ?? null,
    data_entrada: s.data_entrada_sociedade ?? null,
    faixa_etaria: FAIXA_ETARIA[s.faixa_etaria] ?? null,
    representante_legal: s.nome_representante ?? null,
  };
}

function yearsSince(date?: string | null): number | null {
  if (!date) return null;
  const ms = Date.now() - new Date(date).getTime();
  return Math.round((ms / (365.25 * 24 * 3600 * 1000)) * 10) / 10;
}

function sn(v?: string | null): boolean | null {
  return v === 'S' ? true : v === 'N' ? false : null;
}

function cnaeCode(c: number | null | undefined): string | null {
  return c == null ? null : String(c).padStart(7, '0');
}

function money(v: unknown): number | null {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const CADASTROS: Record<string, string> = {
  CEIS: 'Cadastro de Empresas Inidôneas e Suspensas',
  CNEP: 'Cadastro Nacional de Empresas Punidas (Lei Anticorrupção)',
  CEPIM: 'Entidades sem fins lucrativos impedidas de receber transferências',
  LENIENCIA: 'Acordo de leniência',
};
const SISTEMAS: Record<string, string> = { SIDA: 'NAO_PREVIDENCIARIA', PREV: 'PREVIDENCIARIA', FGTS: 'FGTS' };

// Sanções da CGU (CEIS, CNEP, CEPIM, leniência) no formato público.
export function sancoesFrom(s: any) {
  if (!s) return null;
  return {
    vigentes: s.vigentes,
    total: s.total,
    atualizado_em: s.atualizado_em?.versao ?? null,
    fonte: s.fonte,
    itens: (s.itens ?? []).map((x: any) => ({
      cadastro: x.cadastro,
      cadastro_descricao: CADASTROS[x.cadastro] ?? null,
      vigente: x.vigente,
      categoria: x.categoria ?? null,
      cnpj: x.cnpj ?? null,
      nome: x.nome ?? null,
      orgao: x.orgao ?? null,
      uf_orgao: x.uf_orgao || null,
      esfera: x.esfera || null,
      abrangencia: x.abrangencia || null,
      data_inicio: x.data_inicio ?? null,
      data_fim: x.data_fim ?? null,
      data_publicacao: x.data_publicacao ?? null,
      data_transito_julgado: x.data_transito ?? null,
      valor_multa: money(x.valor_multa),
      processo: x.processo || null,
      fundamentacao: x.fundamentacao || null,
      situacao: x.situacao ?? null,
      detalhe: x.detalhe ?? null,
      observacoes: x.observacoes ?? null,
    })),
  };
}

// Dívida Ativa da União (PGFN) no formato público.
export function dividaFrom(d: any) {
  if (!d) return null;
  const r = d.resumo;
  return {
    tem_divida: d.tem_divida,
    referencia: d.referencia?.versao ?? null,
    fonte: d.fonte,
    resumo: r
      ? {
          inscricoes: r.inscricoes,
          valor_total: money(r.valor_total),
          valor_como_devedor_principal: money(r.valor_principal),
          valor_ajuizado: money(r.valor_ajuizado),
          valor_nao_previdenciario: money(r.valor_nao_previdenciario),
          valor_previdenciario: money(r.valor_previdenciario),
          valor_fgts: money(r.valor_fgts),
          inscricoes_em_cobranca: r.em_cobranca,
          primeira_inscricao: r.primeira_inscricao ?? null,
          ultima_inscricao: r.ultima_inscricao ?? null,
        }
      : null,
    inscricoes: (d.inscricoes ?? []).map((x: any) => ({
      numero: x.numero_inscricao,
      cnpj: x.cnpj,
      tipo: SISTEMAS[x.sistema] ?? x.sistema,
      devedor: x.tipo_devedor,
      situacao: x.tipo_situacao,
      situacao_detalhe: x.situacao,
      receita: x.receita ?? null,
      data_inscricao: x.data_inscricao ?? null,
      ajuizada: x.ajuizado,
      valor: money(x.valor),
      uf: x.uf || null,
      unidade: x.unidade || null,
    })),
    inscricoes_omitidas: d.inscricoes_omitidas ?? 0,
  };
}

// Linha de prospecção (resultado de busca com full=1).
export function leadFromRow(r: any) {
  const tels = telefones(r);
  return {
    cnpj: r.cnpj,
    cnpj_formatado: formatCnpj(r.cnpj),
    razao_social: r.razao_social,
    nome_fantasia: r.nome_fantasia ?? null,
    matriz: r.matriz_filial === 1,
    situacao: SITUACOES[r.situacao_cadastral] ?? String(r.situacao_cadastral),
    data_situacao: r.data_situacao_cadastral ?? null,
    abertura: r.data_inicio_atividade ?? null,
    idade_anos: yearsSince(r.data_inicio_atividade),
    natureza_juridica: r.natureza_juridica ?? null,
    porte: PORTES[r.porte] ?? null,
    capital_social: r.capital_social ?? null,
    simples: sn(r.opcao_simples),
    mei: sn(r.opcao_mei),
    cnae_principal: { codigo: cnaeCode(r.cnae_fiscal_principal), descricao: r.cnae_descricao ?? null },
    cnaes_secundarios: (r.cnae_fiscal_secundaria ?? []).map(cnaeCode),
    endereco: {
      tipo_logradouro: r.tipo_logradouro ?? null,
      logradouro: r.logradouro ?? null,
      numero: r.numero ?? null,
      complemento: r.complemento ?? null,
      bairro: r.bairro ?? null,
      cep: r.cep ?? null,
      municipio: r.municipio_nome ?? null,
      municipio_codigo_rf: r.municipio ?? null,
      uf: r.uf ?? null,
    },
    contato: {
      telefones: tels.map((t) => t.numero),
      telefones_detalhe: tels,
      celular: tels.find((t) => t.tipo === 'celular')?.numero ?? null,
      ...emailInfo(r),
    },
    compliance: {
      sancoes_vigentes: r.sancoes_vigentes ?? null,
      divida_ativa_total: money(r.divida_ativa_total),
    },
    ...(Array.isArray(r.socios) ? { socios_total: r.socios_total ?? r.socios.length, socios: r.socios.map(socioResumo) } : {}),
  };
}

// Ficha completa (enriquecimento).
export function companyFromFicha(d: any, opts: { filiais?: boolean } = {}) {
  const e = d.estabelecimento;
  const emp = d.empresa ?? {};
  const si = d.simples ?? {};
  const [principal, ...secundarias] = d.atividades ?? [];
  const atividade = (a: any) =>
    a && {
      codigo: cnaeCode(a.codigo),
      descricao: a.descricao,
      divisao: a.divisao ? { codigo: a.divisao, descricao: a.divisao_desc } : null,
      secao: a.secao ? { codigo: a.secao, descricao: a.secao_desc } : null,
    };
  return {
    cnpj: e.cnpj,
    cnpj_formatado: formatCnpj(e.cnpj),
    cnpj_basico: e.cnpj_basico,
    matriz: e.matriz_filial === 1,
    razao_social: emp.razao_social ?? null,
    nome_fantasia: e.nome_fantasia ?? null,
    situacao: {
      codigo: SITUACOES[e.situacao_cadastral] ?? String(e.situacao_cadastral),
      data: e.data_situacao_cadastral ?? null,
      motivo: e.motivo_descricao ?? null,
      especial: e.situacao_especial ?? null,
    },
    abertura: e.data_inicio_atividade ?? null,
    idade_anos: yearsSince(e.data_inicio_atividade),
    natureza_juridica: emp.natureza_juridica ? { codigo: emp.natureza_juridica, descricao: emp.natureza_descricao } : null,
    porte: PORTES[emp.porte] ?? null,
    capital_social: emp.capital_social ?? null,
    ente_federativo: emp.ente_federativo ?? null,
    simples: { optante: sn(si.opcao_simples), data_opcao: si.data_opcao_simples ?? null, data_exclusao: si.data_exclusao_simples ?? null },
    mei: { optante: sn(si.opcao_mei), data_opcao: si.data_opcao_mei ?? null, data_exclusao: si.data_exclusao_mei ?? null },
    atividade_principal: atividade(principal) ?? null,
    atividades_secundarias: secundarias.map(atividade),
    endereco: {
      tipo_logradouro: e.tipo_logradouro ?? null,
      logradouro: e.logradouro ?? null,
      numero: e.numero ?? null,
      complemento: e.complemento ?? null,
      bairro: e.bairro ?? null,
      cep: e.cep ?? null,
      municipio: e.municipio_nome ?? null,
      municipio_codigo_rf: e.municipio ?? null,
      uf: e.uf ?? null,
      pais: e.pais_descricao ?? null,
      cidade_exterior: e.nome_cidade_exterior ?? null,
    },
    contato: {
      telefones: telefones(e).map((t) => t.numero),
      telefones_detalhe: telefones(e),
      celular: telefones(e).find((t) => t.tipo === 'celular')?.numero ?? null,
      fax: phone(e.ddd_fax, e.fax),
      email: e.email ? String(e.email).toLowerCase() : null,
    },
    responsavel: emp.qualificacao_responsavel_descricao ?? null,
    socios: (d.socios ?? []).map((s: any) => ({
      nome: s.nome_socio,
      tipo: TIPO_SOCIO[s.identificador_socio] ?? null,
      documento: s.cnpj_cpf_socio ?? null,
      qualificacao: s.qualificacao_descricao ?? null,
      data_entrada: s.data_entrada_sociedade ?? null,
      faixa_etaria: FAIXA_ETARIA[s.faixa_etaria] ?? null,
      pais: s.pais_descricao ?? null,
      representante_legal: s.nome_representante
        ? { nome: s.nome_representante, documento: s.representante_legal ?? null, qualificacao: s.qualificacao_representante_descricao ?? null }
        : null,
      empresas_do_socio: s.participacoes ?? null,
    })),
    estabelecimentos_total: d.filiais_total ?? null,
    ...(opts.filiais
      ? {
          estabelecimentos: (d.filiais ?? []).map((f: any) => ({
            cnpj: f.cnpj,
            matriz: f.matriz_filial === 1,
            nome_fantasia: f.nome_fantasia ?? null,
            situacao: SITUACOES[f.situacao_cadastral] ?? null,
            abertura: f.data_inicio_atividade ?? null,
            municipio: f.municipio_nome ?? null,
            uf: f.uf ?? null,
            cnae_principal: cnaeCode(f.cnae_fiscal_principal),
          })),
        }
      : {}),
    participacoes_societarias: (d.participacoes ?? []).map((p: any) => ({
      cnpj: p.cnpj,
      razao_social: p.razao_social,
      qualificacao: p.qualificacao,
      data_entrada: p.data_entrada_sociedade,
      situacao: SITUACOES[p.situacao_cadastral] ?? null,
    })),
    sancoes: sancoesFrom(d.sancoes),
    divida_ativa: dividaFrom(d.divida_ativa ? { ...d.divida_ativa, inscricoes: (d.divida_ativa.inscricoes ?? []).slice(0, 20) } : null),
  };
}
