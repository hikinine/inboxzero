// Fonte única da documentação: vira /api/v1/openapi.json e a página /docs.

export type Param = { name: string; in: 'path' | 'query' | 'body'; type: string; required?: boolean; desc: string; example?: string };
export type Endpoint = {
  id: string;
  method: 'GET' | 'POST';
  path: string;
  group: 'Enriquecimento' | 'Compliance' | 'Prospecção' | 'Sócios' | 'Referências' | 'Conta e auditoria';
  title: string;
  desc: string;
  cost: string;
  params: Param[];
  curl: string;
  response: unknown;
};

export const BASE_URL = 'https://cnpj.codehall.io/api/v1';

export const FILTER_PARAMS: Param[] = [
  { name: 'q', in: 'query', type: 'string', desc: 'Nome: busca na razão social e no nome fantasia (todas as palavras precisam aparecer).', example: 'padaria' },
  { name: 'uf', in: 'query', type: 'lista', desc: 'UFs, separadas por vírgula.', example: 'BA,SE' },
  { name: 'municipio', in: 'query', type: 'lista', desc: 'Códigos de município da Receita (veja /referencias/municipios).', example: '3849' },
  { name: 'cnae', in: 'query', type: 'lista', desc: 'Subclasses CNAE com 7 dígitos (veja /referencias/cnaes).', example: '4721102' },
  { name: 'cnae_secundario', in: 'query', type: 'boolean', desc: 'Também casa o CNAE nas atividades secundárias.' },
  { name: 'divisao', in: 'query', type: 'lista', desc: 'Divisões CNAE (2 dígitos), ex.: 56 = alimentação.', example: '56' },
  { name: 'secao', in: 'query', type: 'lista', desc: 'Seções CNAE (A–U).', example: 'G' },
  { name: 'natureza_juridica', in: 'query', type: 'lista', desc: 'Códigos de natureza jurídica (4 dígitos), ex.: 2062 = LTDA.', example: '2062' },
  { name: 'porte', in: 'query', type: 'lista', desc: 'MICRO_EMPRESA, EMPRESA_PEQUENO_PORTE, DEMAIS, NAO_INFORMADO.', example: 'MICRO_EMPRESA' },
  { name: 'situacao', in: 'query', type: 'lista', desc: 'ATIVA (padrão), BAIXADA, INAPTA, SUSPENSA, NULA ou TODAS.', example: 'ATIVA' },
  { name: 'simples', in: 'query', type: 'boolean', desc: 'Optante (true) ou não (false) do Simples Nacional.' },
  { name: 'mei', in: 'query', type: 'boolean', desc: 'É (true) ou não é (false) MEI.' },
  { name: 'matriz', in: 'query', type: 'boolean', desc: 'Só matrizes (true) ou só filiais (false).' },
  { name: 'abertura_de', in: 'query', type: 'date', desc: 'Aberta a partir de (AAAA-MM-DD).', example: '2025-01-01' },
  { name: 'abertura_ate', in: 'query', type: 'date', desc: 'Aberta até (AAAA-MM-DD).' },
  { name: 'capital_min', in: 'query', type: 'number', desc: 'Capital social mínimo (R$).' },
  { name: 'capital_max', in: 'query', type: 'number', desc: 'Capital social máximo (R$).' },
  { name: 'com_email', in: 'query', type: 'boolean', desc: 'Só empresas com e-mail cadastrado.' },
  { name: 'com_telefone', in: 'query', type: 'boolean', desc: 'Só empresas com telefone cadastrado.' },
  { name: 'com_celular', in: 'query', type: 'boolean', desc: 'Só empresas com pelo menos um celular (telefone começando em 6 a 9).' },
  { name: 'email_proprio', in: 'query', type: 'boolean', desc: 'Só empresas com e-mail que não é compartilhado: tira os e-mails usados por 5 ou mais empresas diferentes, quase sempre o do contador.' },
  { name: 'socios_min', in: 'query', type: 'integer', desc: 'Número mínimo de sócios no quadro societário (MEI e empresário individual têm 0).', example: '2' },
  { name: 'socios_max', in: 'query', type: 'integer', desc: 'Número máximo de sócios.' },
  { name: 'bairro', in: 'query', type: 'string', desc: 'Parte do nome do bairro.' },
  { name: 'cep', in: 'query', type: 'string', desc: 'Prefixo do CEP (2 a 8 dígitos), ex.: 401 = Salvador centro.' },
  { name: 'sancoes', in: 'query', type: 'string', desc: '"sem": tira empresas com sanção vigente na CGU (CEIS, CNEP, CEPIM). "com": só as sancionadas.', example: 'sem' },
  { name: 'divida_ativa', in: 'query', type: 'string', desc: '"sem": só empresas sem inscrição na Dívida Ativa da União (PGFN). "com": só as devedoras.', example: 'sem' },
  { name: 'divida_ativa_min', in: 'query', type: 'number', desc: 'Dívida Ativa total mínima (R$), somando as inscrições da empresa.' },
  { name: 'divida_ativa_max', in: 'query', type: 'number', desc: 'Dívida Ativa total máxima (R$).' },
  { name: 'situacao_desde', in: 'query', type: 'date', desc: 'Situação cadastral atual a partir desta data (AAAA-MM-DD). Com situacao=BAIXADA, traz quem fechou desde então.' },
  { name: 'situacao_ate', in: 'query', type: 'date', desc: 'Situação cadastral atual até esta data.' },
  { name: 'uf_excluir', in: 'query', type: 'lista', desc: 'Tira estas UFs do resultado.' },
  { name: 'municipio_excluir', in: 'query', type: 'lista', desc: 'Tira estes municípios (códigos da Receita).' },
  { name: 'cnae_excluir', in: 'query', type: 'lista', desc: 'Tira estas subclasses CNAE (7 dígitos).', example: '5611203' },
  { name: 'divisao_excluir', in: 'query', type: 'lista', desc: 'Tira estas divisões CNAE (2 dígitos).' },
  { name: 'secao_excluir', in: 'query', type: 'lista', desc: 'Tira estas seções CNAE (A–U).' },
  { name: 'natureza_juridica_excluir', in: 'query', type: 'lista', desc: 'Tira estas naturezas jurídicas, ex.: 2135 = empresário individual.', example: '2135' },
  { name: 'porte_excluir', in: 'query', type: 'lista', desc: 'Tira estes portes.' },
  { name: 'excluir_cnpjs', in: 'query', type: 'lista', desc: 'CNPJs (14 dígitos) ou raízes (8) que você já tem e não quer receber de novo. Até 5.000 por requisição; para listas grandes use POST.' },
  { name: 'ordem', in: 'query', type: 'string', desc: 'relevancia (com q), abertura_desc (padrão sem q), abertura_asc, capital_desc, nome. Não combina com cursor.' },
];

// Parâmetros de saída das listas de leads (prospecção e similares).
const LEAD_OUTPUT_PARAMS: Param[] = [
  { name: 'incluir', in: 'query', type: 'lista', desc: 'Dados extras em cada lead. "socios" traz o quadro societário (até 10 sócios por empresa) e socios_total.', example: 'socios' },
  { name: 'somente_ineditos', in: 'query', type: 'boolean', desc: 'Devolve só leads que a sua conta ainda não recebeu. Com cursor, a página é completada com os próximos inéditos.' },
];

const LEAD_EXAMPLE = {
  cnpj: '58952157000105',
  cnpj_formatado: '58.952.157/0001-05',
  razao_social: 'EXEMPLO SERVICOS DE TECNOLOGIA LTDA',
  nome_fantasia: null,
  matriz: true,
  situacao: 'ATIVA',
  data_situacao: '2025-01-17',
  abertura: '2025-01-17',
  idade_anos: 1.9,
  natureza_juridica: 2062,
  porte: 'MICRO_EMPRESA',
  capital_social: 1000,
  simples: true,
  mei: false,
  cnae_principal: { codigo: '6202300', descricao: 'Desenvolvimento e licenciamento de programas de computador customizáveis' },
  cnaes_secundarios: ['6201501', '6204000'],
  endereco: {
    tipo_logradouro: 'AVENIDA',
    logradouro: 'SETE DE SETEMBRO',
    numero: '2775',
    complemento: null,
    bairro: 'REBOUÇAS',
    cep: '80230010',
    municipio: 'CURITIBA',
    municipio_codigo_rf: 7535,
    uf: 'PR',
  },
  contato: {
    telefones: ['+5541988121153', '+554133221100'],
    telefones_detalhe: [
      { numero: '+5541988121153', tipo: 'celular' },
      { numero: '+554133221100', tipo: 'fixo' },
    ],
    celular: '+5541988121153',
    email: 'contato@exemplo.com.br',
    email_proprio: true,
    email_compartilhado_com: null,
  },
  compliance: { sancoes_vigentes: 0, divida_ativa_total: 0 },
  ja_entregue: false,
};

const LEAD_SOCIOS_EXAMPLE = {
  socios_total: 2,
  socios: [
    { nome: 'ANA PAULA EXEMPLO', tipo: 'PESSOA_FISICA', documento: '***123456**', qualificacao: 'Sócio-Administrador', data_entrada: '2025-01-17', faixa_etaria: '31-40', representante_legal: null },
    { nome: 'CARLOS EXEMPLO', tipo: 'PESSOA_FISICA', documento: '***654321**', qualificacao: 'Sócio', data_entrada: '2025-01-17', faixa_etaria: '41-50', representante_legal: null },
  ],
};

export const ENDPOINTS: Endpoint[] = [
  {
    id: 'empresa',
    method: 'GET',
    path: '/empresas/{cnpj}',
    group: 'Enriquecimento',
    title: 'Ficha completa de uma empresa',
    desc: 'Tudo o que a Receita publica sobre o CNPJ: cadastro, situação, endereço, contatos, atividades com a hierarquia CNAE, Simples/MEI, quadro societário e participações em outras empresas. Com a raiz (8 dígitos), devolve a matriz.',
    cost: '1 crédito (0 se não encontrar)',
    params: [
      { name: 'cnpj', in: 'path', type: 'string', required: true, desc: '14 dígitos (com ou sem máscara) ou raiz de 8.', example: '47960950000121' },
      { name: 'estabelecimentos', in: 'query', type: 'boolean', desc: 'Inclui a lista de filiais (até 300).' },
    ],
    curl: `curl ${BASE_URL}/empresas/47960950000121 \\\n  -H "Authorization: Bearer $CNPJ_API_KEY"`,
    response: {
      cnpj: '47960950000121',
      cnpj_formatado: '47.960.950/0001-21',
      cnpj_basico: '47960950',
      matriz: true,
      razao_social: 'MAGAZINE LUIZA S/A',
      nome_fantasia: 'MAGAZINE LUIZA',
      situacao: { codigo: 'ATIVA', data: '2005-11-03', motivo: 'SEM MOTIVO', especial: null },
      abertura: '1966-10-24',
      idade_anos: 60.1,
      natureza_juridica: { codigo: 2046, descricao: 'Sociedade Anônima Aberta' },
      porte: 'DEMAIS',
      capital_social: 14202162484,
      simples: { optante: false, data_opcao: null, data_exclusao: null },
      mei: { optante: false, data_opcao: null, data_exclusao: null },
      atividade_principal: {
        codigo: '4713004',
        descricao: 'Lojas de departamentos ou magazines, exceto lojas francas (Duty free)',
        divisao: { codigo: '47', descricao: 'COMÉRCIO VAREJISTA' },
        secao: { codigo: 'G', descricao: 'COMÉRCIO; REPARAÇÃO DE VEÍCULOS AUTOMOTORES E MOTOCICLETAS' },
      },
      atividades_secundarias: ['…'],
      endereco: { logradouro: 'VOLUNTARIOS DA FRANCA', numero: '1465', bairro: 'CENTRO', cep: '14400490', municipio: 'FRANCA', uf: 'SP', '…': '…' },
      contato: { telefones: ['+551637112002'], fax: '+551637241406', email: 'fiscal.estadual@magazineluiza.com.br' },
      responsavel: 'Diretor',
      socios: [
        {
          nome: 'FREDERICO TRAJANO INACIO RODRIGUES',
          tipo: 'PESSOA_FISICA',
          documento: '***123456**',
          qualificacao: 'Presidente',
          data_entrada: '2015-12-29',
          faixa_etaria: '41-50',
          pais: null,
          representante_legal: null,
          empresas_do_socio: 7,
        },
      ],
      estabelecimentos_total: 1918,
      participacoes_societarias: [{ cnpj: '…', razao_social: '…', qualificacao: 'Sócio', data_entrada: '…', situacao: 'ATIVA' }],
    },
  },
  {
    id: 'lote',
    method: 'POST',
    path: '/empresas/lote',
    group: 'Enriquecimento',
    title: 'Enriquecer uma lista de CNPJs',
    desc: 'Até 100 CNPJs por chamada. Cada item volta com status: encontrado, nao_encontrado, invalido (DV errado), sem_creditos ou erro. Ideal para enriquecer uma planilha ou CRM.',
    cost: '1 crédito por CNPJ encontrado',
    params: [{ name: 'cnpjs', in: 'body', type: 'string[]', required: true, desc: 'Lista de CNPJs (14 dígitos, com ou sem máscara). Duplicados são ignorados.' }],
    curl: `curl -X POST ${BASE_URL}/empresas/lote \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"cnpjs": ["47960950000121", "00.000.000/0001-91"]}'`,
    response: {
      total: 2,
      creditos_usados: 2,
      resumo: { encontrado: 2, nao_encontrado: 0, invalido: 0, sem_creditos: 0, erro: 0 },
      resultados: [{ cnpj: '47960950000121', status: 'encontrado', empresa: { '…': 'mesma ficha de GET /empresas/{cnpj}' } }],
    },
  },
  {
    id: 'relacionadas',
    method: 'GET',
    path: '/empresas/{cnpj}/relacionadas',
    group: 'Enriquecimento',
    title: 'Empresas ligadas pelos mesmos sócios',
    desc: 'Para cada sócio da empresa, as outras empresas em que ele aparece (mesmo nome e mesmo documento mascarado). Bom para mapear grupos econômicos.',
    cost: '1 crédito',
    params: [{ name: 'cnpj', in: 'path', type: 'string', required: true, desc: 'CNPJ ou raiz.' }],
    curl: `curl ${BASE_URL}/empresas/47960950000121/relacionadas \\\n  -H "Authorization: Bearer $CNPJ_API_KEY"`,
    response: {
      cnpj_basico: '47960950',
      total: 1,
      empresas: [{ via_socio: { nome: 'FULANO DE TAL', documento: '***123456**' }, cnpj: '…', razao_social: '…', qualificacao: 'Diretor', situacao: 'ATIVA' }],
    },
  },
  {
    id: 'compliance',
    method: 'GET',
    path: '/empresas/{cnpj}/compliance',
    group: 'Compliance',
    title: 'Sanções e Dívida Ativa de uma empresa',
    desc: 'Sanções da CGU (CEIS, CNEP, CEPIM e acordos de leniência) e todas as inscrições na Dívida Ativa da União (PGFN: não previdenciária, previdenciária e FGTS). Vale para a empresa toda, somando matriz e filiais pela raiz do CNPJ. `alerta` é true se houver sanção vigente ou dívida. A ficha de /empresas/{cnpj} traz os mesmos blocos, com até 20 inscrições.',
    cost: '1 crédito (0 se não encontrar)',
    params: [{ name: 'cnpj', in: 'path', type: 'string', required: true, desc: 'CNPJ (14 dígitos) ou raiz (8).', example: '12345678000195' }],
    curl: `curl ${BASE_URL}/empresas/12345678000195/compliance \\\n  -H "Authorization: Bearer $CNPJ_API_KEY"`,
    response: {
  "cnpj_basico": "12345678",
  "cnpj_consultado": "12.345.678/0001-95",
  "razao_social": "EXEMPLO AUTOMACAO INDUSTRIAL LTDA",
  "alerta": true,
  "sancoes": {
    "vigentes": 1,
    "total": 1,
    "atualizado_em": "ceis=20261127 cnep=20261127 cepim=20261126 leniencia=20261127",
    "fonte": "CGU / Portal da Transparência (CEIS, CNEP, CEPIM, Acordos de Leniência)",
    "itens": [
      {
        "cadastro": "CEIS",
        "cadastro_descricao": "Cadastro de Empresas Inidôneas e Suspensas",
        "vigente": true,
        "categoria": "Declaração de Inidoneidade com prazo determinado",
        "cnpj": "12345678000195",
        "nome": "EXEMPLO AUTOMACAO INDUSTRIAL LTDA",
        "orgao": "Câmara Municipal de Exemplo - MG",
        "uf_orgao": "MG",
        "esfera": "MUNICIPAL",
        "abrangencia": "Todas as Esferas em todos os Poderes",
        "data_inicio": "2025-03-25",
        "data_fim": "2029-03-25",
        "data_publicacao": "2025-03-11",
        "data_transito_julgado": "2025-03-24",
        "valor_multa": null,
        "processo": "04/2024",
        "fundamentacao": "LEI 8666 - ART. 87, IV - …",
        "situacao": null,
        "detalhe": null,
        "observacoes": null
      }
    ]
  },
  "divida_ativa": {
    "tem_divida": true,
    "referencia": "2026_trimestre_03",
    "fonte": "PGFN, Dívida Ativa da União (SIDA, Previdenciária e FGTS)",
    "resumo": {
      "inscricoes": 3,
      "valor_total": 445849.43,
      "valor_como_devedor_principal": 445849.43,
      "valor_ajuizado": null,
      "valor_nao_previdenciario": 445849.43,
      "valor_previdenciario": null,
      "valor_fgts": null,
      "inscricoes_em_cobranca": 1,
      "primeira_inscricao": "2021-07-26",
      "ultima_inscricao": "2025-02-10"
    },
    "inscricoes": [
      {
        "numero": "6062100000000",
        "cnpj": "12345678000195",
        "tipo": "NAO_PREVIDENCIARIA",
        "devedor": "PRINCIPAL",
        "situacao": "Em cobrança",
        "situacao_detalhe": "ATIVA EM COBRANCA",
        "receita": "Receita da dívida ativa - IRPJ",
        "data_inscricao": "2025-02-10",
        "ajuizada": false,
        "valor": 301245.1,
        "uf": "MG",
        "unidade": "MINAS GERAIS"
      }
    ],
    "inscricoes_omitidas": 0
  }
},
  },
  {
    id: 'prospeccao',
    method: 'GET',
    path: '/prospeccao',
    group: 'Prospecção',
    title: 'Gerar lista de leads',
    desc: 'Combine nome, região, atividade, porte, regime tributário, idade, capital, qualidade do contato e exclusões. Também aceita POST com os mesmos campos em JSON (listas como arrays). Dois jeitos de paginar: pagina/por_pagina, até o registro 10.000, na ordem que você escolher; ou cursor, sem teto e com até 1.000 leads por página, para percorrer um segmento inteiro (comece com cursor=* e repita com o proximo_cursor até ele vir null). O cursor só vale para empresas ativas e não aceita bairro, cnae_secundario nem situacao_desde/ate. Cada lead é cobrado uma vez por conta: se ele voltar em outra busca, vem com ja_entregue = true e não custa nada. O campo base traz o mês dos dados da Receita; quando ele muda, um cursor antigo é recusado (cursor_expired) e a varredura recomeça. Sem créditos para a página toda, a página vem menor.',
    cost: '1 crédito por lead inédito para a conta (lead já entregue: grátis)',
    params: [
      ...FILTER_PARAMS,
      ...LEAD_OUTPUT_PARAMS,
      { name: 'pagina', in: 'query', type: 'integer', desc: 'Página (começa em 1). Ignorada quando há cursor.' },
      { name: 'por_pagina', in: 'query', type: 'integer', desc: 'Registros por página: de 1 a 100 (padrão 25); com cursor, de 1 a 1.000 (padrão 100).' },
      { name: 'cursor', in: 'query', type: 'string', desc: 'Liga a varredura. "*" começa do início; depois envie o proximo_cursor da resposta anterior, com os mesmos filtros.', example: '*' },
    ],
    curl: `curl -G ${BASE_URL}/prospeccao \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  -d uf=BA -d municipio=3849 -d cnae=5611201 \\\n  -d com_telefone=true -d abertura_de=2025-01-01 -d por_pagina=50`,
    response: {
      filtros: { uf: ['BA'], municipio: [3849], cnae: ['5611201'], com_telefone: true, abertura_de: '2025-01-01', situacao: ['ATIVA'] },
      base: '2026-12',
      pagina: 1,
      por_pagina: 50,
      total: 9773,
      total_e_minimo: false,
      tem_mais: true,
      creditos_usados: 50,
      resultados: [LEAD_EXAMPLE],
    },
  },
  {
    id: 'varredura',
    method: 'POST',
    path: '/prospeccao',
    group: 'Prospecção',
    title: 'Varrer um segmento inteiro (cursor)',
    desc: 'A mesma rota de prospecção no modo cursor, que é o indicado para alimentar outro sistema: percorre todos os leads do filtro, sem o teto de 10.000, em páginas de até 1.000. Guarde o proximo_cursor a cada página e continue de onde parou; quando ele vier null, acabou. Para puxar só as empresas novas a cada mês, repita a varredura com abertura_de no dia da última coleta, ou com somente_ineditos=true. Em excluir_cnpjs vai o que você já tem na sua base (CNPJs ou raízes).',
    cost: '1 crédito por lead inédito para a conta (lead já entregue: grátis)',
    params: [
      { name: 'cursor', in: 'body', type: 'string', required: true, desc: '"*" na primeira chamada; depois o proximo_cursor da resposta anterior.', example: '*' },
      { name: 'por_pagina', in: 'body', type: 'integer', desc: 'De 1 a 1.000 (padrão 100).' },
      { name: 'incluir', in: 'body', type: 'string[]', desc: '["socios"] para receber o quadro societário em cada lead.' },
      { name: 'somente_ineditos', in: 'body', type: 'boolean', desc: 'Pula os leads que a conta já recebeu.' },
      { name: 'excluir_cnpjs', in: 'body', type: 'string[]', desc: 'Até 5.000 CNPJs ou raízes a deixar de fora.' },
      { name: '(filtros)', in: 'body', type: 'string', desc: 'Qualquer filtro da prospecção, com os mesmos nomes; listas como arrays.' },
    ],
    curl: `curl ${BASE_URL}/prospeccao \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" -H "Content-Type: application/json" \\\n  -d '{"cursor": "*", "por_pagina": 1000, "uf": ["SP"], "divisao": ["86"],\n       "com_celular": true, "email_proprio": true, "natureza_juridica_excluir": [2135],\n       "incluir": ["socios"]}'`,
    response: {
      filtros: { uf: ['SP'], divisao: ['86'], com_celular: true, email_proprio: true, natureza_juridica_excluir: [2135], situacao: ['ATIVA'], incluir: ['socios'] },
      base: '2026-12',
      por_pagina: 1000,
      total: 48211,
      total_e_minimo: false,
      tem_mais: true,
      proximo_cursor: 'eyJhIjoyMDAxNDUwMiwiZiI6Ik5…',
      creditos_usados: 1000,
      resultados: [{ ...LEAD_EXAMPLE, ...LEAD_SOCIOS_EXAMPLE }],
    },
  },
  {
    id: 'contagem',
    method: 'GET',
    path: '/prospeccao/contagem',
    group: 'Prospecção',
    title: 'Contar leads de um filtro',
    desc: 'Mesmos filtros da prospecção, mas devolve só o total (até 1.000.000; acima disso, total_e_minimo = true). Use para dimensionar uma lista antes de gastar créditos.',
    cost: 'grátis',
    params: FILTER_PARAMS,
    curl: `curl -G ${BASE_URL}/prospeccao/contagem \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  -d uf=SP -d divisao=62 -d porte=MICRO_EMPRESA`,
    response: { filtros: { uf: ['SP'], divisao: ['62'], porte: ['MICRO_EMPRESA'], situacao: ['ATIVA'] }, total: 61840, total_e_minimo: false },
  },
  {
    id: 'agregado',
    method: 'GET',
    path: '/prospeccao/agregado',
    group: 'Prospecção',
    title: 'Dimensionar um segmento por UF, cidade, CNAE…',
    desc: 'Mesmos filtros da prospecção, mas devolve os totais quebrados por uma dimensão: uf, municipio, cnae, divisao, secao, porte, natureza_juridica, ano_abertura, mei, simples, matriz, com_email, com_telefone, com_celular ou email_proprio. Mostra onde está o mercado antes de gastar créditos. Só empresas ativas; não aceita bairro, cnae_secundario nem situacao_desde/ate. Também aceita POST.',
    cost: 'grátis',
    params: [
      ...FILTER_PARAMS,
      { name: 'por', in: 'query', type: 'string', desc: 'Dimensão do agrupamento (padrão uf).', example: 'municipio' },
      { name: 'limite', in: 'query', type: 'integer', desc: 'Quantos grupos devolver, do maior para o menor: de 1 a 500 (padrão 50).' },
    ],
    curl: `curl -G ${BASE_URL}/prospeccao/agregado \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  -d uf=BA -d divisao=86 -d com_celular=true -d por=municipio -d limite=5`,
    response: {
      filtros: { uf: ['BA'], divisao: ['86'], com_celular: true, situacao: ['ATIVA'] },
      por: 'municipio',
      total: 21480,
      grupos_total: 398,
      grupos: [
        { chave: 3849, descricao: 'SALVADOR', uf: 'BA', total: 8915 },
        { chave: 3515, descricao: 'FEIRA DE SANTANA', uf: 'BA', total: 1702 },
      ],
    },
  },
  {
    id: 'similares',
    method: 'GET',
    path: '/empresas/{cnpj}/similares',
    group: 'Prospecção',
    title: 'Empresas parecidas com um cliente',
    desc: 'A partir de um CNPJ de referência (um cliente bom, por exemplo), lista empresas ativas com o mesmo CNAE principal, ordenadas por proximidade: mesma cidade primeiro, depois mesmo porte, mesmo regime MEI, capital e idade parecidos. O escopo define até onde procurar. Outros estabelecimentos da própria empresa ficam de fora.',
    cost: '1 crédito por lead inédito para a conta (lead já entregue: grátis)',
    params: [
      { name: 'cnpj', in: 'path', type: 'string', required: true, desc: 'CNPJ de referência, com 14 dígitos.', example: '47960950000121' },
      { name: 'escopo', in: 'query', type: 'string', desc: 'municipio, uf (padrão) ou brasil.', example: 'uf' },
      { name: 'com_email', in: 'query', type: 'boolean', desc: 'Só com e-mail.' },
      { name: 'com_telefone', in: 'query', type: 'boolean', desc: 'Só com telefone.' },
      { name: 'com_celular', in: 'query', type: 'boolean', desc: 'Só com celular.' },
      { name: 'email_proprio', in: 'query', type: 'boolean', desc: 'Só com e-mail que não é de contador.' },
      { name: 'matriz', in: 'query', type: 'boolean', desc: 'Só matrizes (true) ou só filiais (false).' },
      { name: 'mei', in: 'query', type: 'boolean', desc: 'É ou não é MEI.' },
      { name: 'simples', in: 'query', type: 'boolean', desc: 'Optante ou não do Simples.' },
      { name: 'excluir_cnpjs', in: 'query', type: 'lista', desc: 'CNPJs ou raízes que você já tem.' },
      ...LEAD_OUTPUT_PARAMS,
      { name: 'pagina', in: 'query', type: 'integer', desc: 'Página (começa em 1).' },
      { name: 'por_pagina', in: 'query', type: 'integer', desc: 'De 1 a 100 (padrão 25).' },
    ],
    curl: `curl -G ${BASE_URL}/empresas/58952157000105/similares \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  -d escopo=municipio -d com_celular=true -d por_pagina=50`,
    response: {
      referencia: {
        cnpj: '58952157000105',
        cnpj_formatado: '58.952.157/0001-05',
        razao_social: 'EXEMPLO SERVICOS DE TECNOLOGIA LTDA',
        cnae_principal: { codigo: '6202300', descricao: 'Desenvolvimento e licenciamento de programas de computador customizáveis' },
        municipio: 'CURITIBA',
        uf: 'PR',
        porte: 'MICRO_EMPRESA',
        capital_social: 1000,
      },
      filtros: { escopo: 'municipio', com_celular: true },
      pagina: 1,
      por_pagina: 50,
      total: 2317,
      total_e_minimo: false,
      tem_mais: true,
      creditos_usados: 50,
      resultados: [LEAD_EXAMPLE],
    },
  },
  {
    id: 'socios',
    method: 'GET',
    path: '/socios',
    group: 'Sócios',
    title: 'Buscar sócios',
    desc: 'Pessoas e empresas sócias por nome (todas as palavras) ou pelos 6 dígitos do meio do CPF. Agrupa por nome + documento e diz em quantas empresas cada um aparece. Até 200 resultados.',
    cost: '1 crédito',
    params: [
      { name: 'q', in: 'query', type: 'string', required: true, desc: 'Nome (mín. 3 letras) ou miolo do CPF (6 dígitos).', example: 'luiza trajano' },
      { name: 'tipo', in: 'query', type: 'string', desc: 'PESSOA_FISICA, PESSOA_JURIDICA ou ESTRANGEIRO.' },
    ],
    curl: `curl -G ${BASE_URL}/socios \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  --data-urlencode "q=luiza trajano"`,
    response: {
      q: 'luiza trajano',
      total: 1,
      socios: [{ nome: 'LUIZA HELENA TRAJANO INACIO RODRIGUES', documento: '***123456**', tipo: 'PESSOA_FISICA', faixa_etaria: '71-80', empresas: 12, primeira_entrada: '1991-05-02' }],
    },
  },
  {
    id: 'socio_empresas',
    method: 'GET',
    path: '/socios/empresas',
    group: 'Sócios',
    title: 'Empresas de um sócio',
    desc: 'Todas as empresas de um sócio (nome exato + documento mascarado, como vieram de /socios). Até 500.',
    cost: '1 crédito',
    params: [
      { name: 'nome', in: 'query', type: 'string', required: true, desc: 'Nome exato do sócio.' },
      { name: 'documento', in: 'query', type: 'string', desc: 'Documento mascarado (ex.: ***123456**) ou CNPJ do sócio PJ.' },
    ],
    curl: `curl -G ${BASE_URL}/socios/empresas \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  --data-urlencode "nome=LUIZA HELENA TRAJANO INACIO RODRIGUES" \\\n  --data-urlencode "documento=***123456**"`,
    response: {
      nome: 'LUIZA HELENA TRAJANO INACIO RODRIGUES',
      documento: '***123456**',
      total: 12,
      empresas: [{ cnpj: '…', razao_social: '…', qualificacao: 'Diretor', data_entrada: '…', situacao: 'ATIVA', porte: 'DEMAIS', uf: 'SP', municipio: 'FRANCA' }],
    },
  },
  {
    id: 'referencias',
    method: 'GET',
    path: '/referencias/{tipo}',
    group: 'Referências',
    title: 'Tabelas de códigos',
    desc: 'Descubra os códigos usados nos filtros: cnaes, divisoes, municipios (aceita uf) e naturezas.',
    cost: 'grátis',
    params: [
      { name: 'tipo', in: 'path', type: 'string', required: true, desc: 'cnaes, divisoes, municipios ou naturezas.' },
      { name: 'q', in: 'query', type: 'string', required: true, desc: 'Parte do nome ou do código.', example: 'salvador' },
      { name: 'uf', in: 'query', type: 'string', desc: 'Só para municipios.' },
    ],
    curl: `curl -G ${BASE_URL}/referencias/municipios \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  -d q=salvador -d uf=BA`,
    response: { tipo: 'municipios', q: 'salvador', itens: [{ codigo: 3849, nome: 'SALVADOR', uf: 'BA' }] },
  },
  {
    id: 'me',
    method: 'GET',
    path: '/me',
    group: 'Conta e auditoria',
    title: 'Saldo e consumo',
    desc: 'Conta dona da chave, saldo de créditos e consumo dos últimos 30 dias.',
    cost: 'grátis',
    params: [],
    curl: `curl ${BASE_URL}/me -H "Authorization: Bearer $CNPJ_API_KEY"`,
    response: {
      email: 'voce@empresa.com',
      nome: 'Você',
      creditos: 742,
      membro_desde: '2026-11-28T12:00:00.000Z',
      ultimos_30_dias: { requisicoes: 31, creditos_usados: 258, registros_retornados: 412 },
    },
  },
  {
    id: 'uso',
    method: 'GET',
    path: '/uso',
    group: 'Conta e auditoria',
    title: 'Trilha de auditoria',
    desc: 'Cada requisição da sua conta, de todas as chaves e do explorador: quem chamou, o quê, com quais filtros, quantos registros voltaram e quantos créditos custou. Paginação por cursor.',
    cost: 'grátis',
    params: [
      { name: 'desde', in: 'query', type: 'datetime', desc: 'ISO 8601, ex.: 2026-11-01.' },
      { name: 'ate', in: 'query', type: 'datetime', desc: 'ISO 8601.' },
      { name: 'endpoint', in: 'query', type: 'string', desc: 'Parte da rota, ex.: prospeccao.' },
      { name: 'status', in: 'query', type: 'integer', desc: 'Status HTTP, ex.: 402.' },
      { name: 'chave', in: 'query', type: 'string', desc: 'Prefixo da chave (cnpj_xxxxxxxx).' },
      { name: 'limite', in: 'query', type: 'integer', desc: '1 a 200 (padrão 50).' },
      { name: 'cursor', in: 'query', type: 'string', desc: 'proximo_cursor da página anterior.' },
    ],
    curl: `curl -G ${BASE_URL}/uso \\\n  -H "Authorization: Bearer $CNPJ_API_KEY" \\\n  -d desde=2026-11-01 -d endpoint=prospeccao`,
    response: {
      itens: [
        {
          request_id: 'req_q3k1…',
          data: '2026-11-28T14:02:11.000Z',
          origem: 'API',
          chave: { nome: 'Produção', prefixo: 'cnpj_1a2b3c4d' },
          metodo: 'GET',
          endpoint: 'GET /v1/prospeccao',
          parametros: { uf: ['BA'], cnae: ['5611201'], pagina: 1, por_pagina: 50 },
          status: 200,
          erro: null,
          registros: 50,
          creditos: 50,
          duracao_ms: 412,
          ip: '203.0.113.7',
        },
      ],
      proximo_cursor: 'req_q3k1…',
    },
  },
];

export const ERRORS: [number, string, string][] = [
  [400, 'invalid_filter / invalid_cnpj / invalid_body', 'Parâmetro inválido. A mensagem diz qual.'],
  [400, 'missing_filter', 'Prospecção sem q e sem nenhum filtro.'],
  [400, 'invalid_cursor / cursor_mismatch', 'Cursor malformado, ou usado com filtros diferentes dos da busca que o gerou.'],
  [409, 'cursor_expired', 'A base mensal foi atualizada no meio da varredura. Recomece com cursor=*.'],
  [401, 'missing_api_key / invalid_api_key', 'Chave ausente, errada ou revogada.'],
  [402, 'insufficient_credits', 'Saldo zerado. O corpo traz credits e required.'],
  [404, 'not_found', 'CNPJ não está na base da Receita.'],
  [429, 'rate_limited', 'Mais de 120 requisições por minuto na mesma chave. Respeite o Retry-After.'],
  [503, 'upstream_unavailable', 'Base em manutenção (atualização mensal). Tente de novo em instantes.'],
  [504, 'timeout', 'Consulta pesada demais. Adicione filtros (uf, cnae…).'],
];

// ---- OpenAPI 3.1 --------------------------------------------------------------

function schemaOf(type: string): any {
  if (type === 'boolean') return { type: 'boolean' };
  if (type === 'integer') return { type: 'integer' };
  if (type === 'number') return { type: 'number' };
  if (type === 'date') return { type: 'string', format: 'date' };
  if (type === 'datetime') return { type: 'string', format: 'date-time' };
  if (type === 'lista') return { type: 'string', description: 'valores separados por vírgula' };
  if (type === 'string[]') return { type: 'array', items: { type: 'string' } };
  return { type: 'string' };
}

export function openapiDocument() {
  const paths: Record<string, any> = {};
  for (const ep of ENDPOINTS) {
    const body = ep.params.filter((p) => p.in === 'body');
    const op: any = {
      operationId: ep.id,
      tags: [ep.group],
      summary: ep.title,
      description: `${ep.desc}\n\n**Custo:** ${ep.cost}.`,
      parameters: ep.params
        .filter((p) => p.in !== 'body')
        .map((p) => ({ name: p.name, in: p.in, required: !!p.required || p.in === 'path', description: p.desc, schema: schemaOf(p.type), ...(p.example ? { example: p.example } : {}) })),
      responses: {
        '200': { description: 'OK', content: { 'application/json': { example: ep.response } } },
        ...Object.fromEntries(
          [...new Set(ERRORS.map((e) => e[0]))].map((s) => [String(s), { $ref: '#/components/responses/Error' }]),
        ),
      },
    };
    if (body.length)
      op.requestBody = {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: body.filter((p) => p.required).map((p) => p.name),
              // "(filtros)" na tabela da documentação = aceita também os campos de filtro, com os mesmos nomes
              properties: Object.fromEntries(body.filter((p) => !p.name.startsWith('(')).map((p) => [p.name, { ...schemaOf(p.type), description: p.desc }])),
              ...(body.some((p) => p.name.startsWith('(')) ? { additionalProperties: true } : {}),
            },
          },
        },
      };
    paths[ep.path] = { ...(paths[ep.path] ?? {}), [ep.method.toLowerCase()]: op };
    if (ep.id === 'contagem' || ep.id === 'agregado')
      paths[ep.path].post = {
        ...op,
        operationId: `${ep.id}_post`,
        parameters: [],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', description: 'Mesmos campos da versão GET; listas podem ser arrays.' } } } },
      };
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'CNPJ Data API',
      version: '1.0.0',
      description: 'Enriquecimento e prospecção de empresas brasileiras sobre os dados abertos do CNPJ (Receita Federal), atualizados todo mês.',
    },
    servers: [{ url: BASE_URL }],
    security: [{ bearer: [] }],
    tags: ['Enriquecimento', 'Compliance', 'Prospecção', 'Sócios', 'Referências', 'Conta e auditoria'].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: { bearer: { type: 'http', scheme: 'bearer', description: 'API key gerada no painel (cnpj_…). Também aceita o header x-api-key.' } },
      responses: {
        Error: {
          description: 'Erro',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, request_id: { type: 'string' } } } },
              },
            },
          },
        },
      },
    },
  };
}
