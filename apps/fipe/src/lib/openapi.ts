// Fonte única da documentação: vira /api/v1/openapi.json e a página /docs.

export type Param = { name: string; in: 'path' | 'query' | 'body'; type: string; required?: boolean; desc: string; example?: string };
export type Endpoint = {
  id: string;
  method: 'GET' | 'POST';
  path: string;
  group: 'Preços' | 'Busca' | 'Catálogo' | 'Conta e auditoria';
  title: string;
  desc: string;
  cost: string;
  params: Param[];
  curl: string;
  response: unknown;
};

export const BASE_URL = 'https://fipe.codehall.io/api/v1';

const TIPO: Param = { name: 'tipo', in: 'query', type: 'string', required: true, desc: 'carros, motos ou caminhoes.', example: 'carros' };
const REF: Param = { name: 'referencia', in: 'query', type: 'integer', desc: 'Código do mês da tabela (veja /referencias). Padrão: o mais recente.' };

const PRECO_EXEMPLO = {
  codigo_fipe: '005340-6',
  tipo: 'carros',
  marca: { codigo: 59, nome: 'VW - VolksWagen' },
  modelo: { codigo: 5940, nome: 'AMAROK High.CD 2.0 16V TDI 4x4 Dies. Aut' },
  ano_modelo: 2014,
  zero_km: false,
  ano_codigo: '2014-3',
  combustivel: 'Diesel',
  sigla_combustivel: 'D',
  valor: 85386,
  valor_formatado: 'R$ 85.386,00',
  referencia: { codigo: 339, mes: 'novembro/2026' },
  autenticacao: 'f9wppc44yy',
};

export const ENDPOINTS: Endpoint[] = [
  {
    id: 'preco',
    method: 'GET',
    path: '/precos/{codigo_fipe}',
    group: 'Preços',
    title: 'Preço de um veículo',
    desc: 'Preço da Tabela FIPE pelo código FIPE. Sem ano_modelo, devolve todos os anos/combustíveis do código no mês. Use referencia para um mês específico.',
    cost: '1 crédito (0 se não encontrar)',
    params: [
      { name: 'codigo_fipe', in: 'path', type: 'string', required: true, desc: 'Código FIPE, com ou sem traço.', example: '005340-6' },
      { name: 'ano_modelo', in: 'query', type: 'integer|0km', desc: 'Ano-modelo (ex.: 2019) ou 0km.' },
      { name: 'combustivel', in: 'query', type: 'string', desc: 'Gasolina, Álcool, Diesel, Flex… (quando o mesmo ano tem mais de um).' },
      REF,
    ],
    curl: `curl "${BASE_URL}/precos/005340-6?ano_modelo=2014" \\\n  -H "Authorization: Bearer $FIPE_API_KEY"`,
    response: { codigo_fipe: '005340-6', referencia: { codigo: 339, mes: 'novembro/2026' }, itens: [PRECO_EXEMPLO] },
  },
  {
    id: 'historico',
    method: 'GET',
    path: '/precos/{codigo_fipe}/historico',
    group: 'Preços',
    title: 'Histórico de preços',
    desc: 'Série mensal do preço de um código FIPE + ano-modelo em todos os meses da base, com a variação percentual entre o primeiro e o último mês.',
    cost: '1 crédito',
    params: [
      { name: 'codigo_fipe', in: 'path', type: 'string', required: true, desc: 'Código FIPE.' },
      { name: 'ano_modelo', in: 'query', type: 'integer|0km', required: true, desc: 'Ano-modelo ou 0km.' },
      { name: 'combustivel', in: 'query', type: 'string', desc: 'Para desempatar quando houver mais de um.' },
    ],
    curl: `curl "${BASE_URL}/precos/005340-6/historico?ano_modelo=2014" \\\n  -H "Authorization: Bearer $FIPE_API_KEY"`,
    response: {
      codigo_fipe: '005340-6',
      marca: 'VW - VolksWagen',
      modelo: 'AMAROK High.CD 2.0 16V TDI 4x4 Dies. Aut',
      ano_modelo: 2014,
      zero_km: false,
      meses: 6,
      variacao_percentual: -1.26,
      serie: [
        { referencia: { codigo: 334, mes: 'junho/2026' }, valor: 86472, valor_formatado: 'R$ 86.472,00', combustivel: 'Diesel' },
        { referencia: { codigo: 335, mes: 'julho/2026' }, valor: 86039, valor_formatado: 'R$ 86.039,00', combustivel: 'Diesel' },
        { '…': '…' },
        { referencia: { codigo: 339, mes: 'novembro/2026' }, valor: 85386, valor_formatado: 'R$ 85.386,00', combustivel: 'Diesel' },
      ],
    },
  },
  {
    id: 'lote',
    method: 'POST',
    path: '/precos/lote',
    group: 'Preços',
    title: 'Preços em lote',
    desc: 'Até 100 pares código FIPE + ano-modelo por chamada (ideal para avaliar uma frota ou uma planilha de seguros). Cada item volta com status: encontrado, nao_encontrado, invalido ou sem_creditos.',
    cost: '1 crédito por item encontrado',
    params: [
      { name: 'itens', in: 'body', type: 'object[]', required: true, desc: 'Lista de {codigo_fipe, ano_modelo}.' },
      { name: 'referencia', in: 'body', type: 'integer', desc: 'Mês da tabela (padrão: o mais recente).' },
    ],
    curl: `curl -X POST ${BASE_URL}/precos/lote \\\n  -H "Authorization: Bearer $FIPE_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"itens": [{"codigo_fipe": "005340-6", "ano_modelo": 2014}, {"codigo_fipe": "004517-9", "ano_modelo": 2022}]}'`,
    response: {
      total: 2,
      creditos_usados: 2,
      resumo: { encontrado: 2, nao_encontrado: 0, invalido: 0, sem_creditos: 0 },
      resultados: [{ codigo_fipe: '005340-6', ano_modelo: 2014, status: 'encontrado', precos: [PRECO_EXEMPLO] }],
    },
  },
  {
    id: 'busca',
    method: 'GET',
    path: '/busca',
    group: 'Busca',
    title: 'Buscar veículos com preço',
    desc: 'Procure por nome (“onix lt”, “gol 1.0”, “cb 300”) e filtre por tipo, marca, faixa de ano e de valor e combustível. Também aceita POST com os mesmos campos em JSON. Até 5.000 resultados por filtro, 50 por página.',
    cost: '1 crédito por requisição',
    params: [
      { name: 'q', in: 'query', type: 'string', desc: 'Marca e/ou modelo; todas as palavras precisam aparecer.', example: 'onix lt' },
      { name: 'tipo', in: 'query', type: 'string', desc: 'carros, motos ou caminhoes.' },
      { name: 'marca', in: 'query', type: 'integer', desc: 'Código da marca (veja /marcas).' },
      { name: 'ano_min', in: 'query', type: 'integer', desc: 'Ano-modelo mínimo.' },
      { name: 'ano_max', in: 'query', type: 'integer', desc: 'Ano-modelo máximo.' },
      { name: 'valor_min', in: 'query', type: 'number', desc: 'Valor mínimo (R$).' },
      { name: 'valor_max', in: 'query', type: 'number', desc: 'Valor máximo (R$).' },
      { name: 'combustivel', in: 'query', type: 'string', desc: 'Gasolina, Álcool, Diesel, Flex, Elétrico…' },
      { name: 'zero_km', in: 'query', type: 'boolean', desc: 'Só zero quilômetro.' },
      REF,
      { name: 'ordem', in: 'query', type: 'string', desc: 'relevancia (com q), nome, valor_asc, valor_desc, ano_desc, ano_asc.' },
      { name: 'pagina', in: 'query', type: 'integer', desc: 'Página (começa em 1).' },
      { name: 'por_pagina', in: 'query', type: 'integer', desc: '1 a 50 (padrão 25).' },
    ],
    curl: `curl -G ${BASE_URL}/busca \\\n  -H "Authorization: Bearer $FIPE_API_KEY" \\\n  --data-urlencode "q=gol 1.0" -d tipo=carros -d ano_min=2015 -d ordem=valor_asc`,
    response: {
      filtros: { q: 'gol 1.0', tipo: 'carros', ano_min: 2015, ordem: 'valor_asc' },
      referencia: { codigo: 339, mes: 'novembro/2026' },
      pagina: 1,
      por_pagina: 25,
      total: 36,
      total_e_minimo: false,
      tem_mais: true,
      resultados: [PRECO_EXEMPLO],
    },
  },
  {
    id: 'marcas',
    method: 'GET',
    path: '/marcas',
    group: 'Catálogo',
    title: 'Marcas',
    desc: 'Marcas com preço no mês, com a quantidade de modelos.',
    cost: 'grátis',
    params: [TIPO, REF],
    curl: `curl "${BASE_URL}/marcas?tipo=carros" -H "Authorization: Bearer $FIPE_API_KEY"`,
    response: { tipo: 'carros', referencia: { codigo: 339, mes: 'novembro/2026' }, itens: [{ codigo: 59, nome: 'VW - VolksWagen', modelos: '…' }] },
  },
  {
    id: 'modelos',
    method: 'GET',
    path: '/marcas/{marca}/modelos',
    group: 'Catálogo',
    title: 'Modelos de uma marca',
    desc: 'Modelos com código FIPE e faixa de anos disponível.',
    cost: 'grátis',
    params: [{ name: 'marca', in: 'path', type: 'integer', required: true, desc: 'Código da marca.' }, TIPO, REF],
    curl: `curl "${BASE_URL}/marcas/59/modelos?tipo=carros" -H "Authorization: Bearer $FIPE_API_KEY"`,
    response: { tipo: 'carros', marca: 59, itens: [{ codigo: 5940, nome: 'AMAROK High.CD 2.0 16V TDI 4x4 Dies. Aut', codigo_fipe: '005340-6', anos: '…', ano_min: '…', ano_max: '…' }] },
  },
  {
    id: 'anos',
    method: 'GET',
    path: '/marcas/{marca}/modelos/{modelo}/anos',
    group: 'Catálogo',
    title: 'Anos de um modelo',
    desc: 'Anos-modelo e combustíveis com preço (sem o valor; para o valor use /precos).',
    cost: 'grátis',
    params: [
      { name: 'marca', in: 'path', type: 'integer', required: true, desc: 'Código da marca.' },
      { name: 'modelo', in: 'path', type: 'integer', required: true, desc: 'Código do modelo.' },
      TIPO,
      REF,
    ],
    curl: `curl "${BASE_URL}/marcas/59/modelos/5940/anos?tipo=carros" -H "Authorization: Bearer $FIPE_API_KEY"`,
    response: { tipo: 'carros', modelo: 'AMAROK High.CD 2.0 16V TDI 4x4 Dies. Aut', itens: [{ ano_codigo: '2014-3', ano_modelo: 2014, zero_km: false, combustivel: 'Diesel', codigo_fipe: '005340-6' }] },
  },
  {
    id: 'referencias',
    method: 'GET',
    path: '/referencias',
    group: 'Catálogo',
    title: 'Meses da tabela',
    desc: 'Meses da Tabela FIPE já carregados, do mais recente ao mais antigo, com a quantidade de preços por tipo. A base cresce todo dia: o mês corrente entra primeiro e o histórico vai sendo completado para trás (veja /status).',
    cost: 'grátis',
    params: [],
    curl: `curl ${BASE_URL}/referencias -H "Authorization: Bearer $FIPE_API_KEY"`,
    response: { itens: [{ codigo: 339, mes: 'novembro/2026', precos: { total: 51365, carros: 30604, motos: 9078, caminhoes: 11683 } }] },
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
    curl: `curl ${BASE_URL}/me -H "Authorization: Bearer $FIPE_API_KEY"`,
    response: { email: 'voce@empresa.com', creditos: 958, ultimos_30_dias: { requisicoes: 44, creditos_usados: 42, registros_retornados: 310 } },
  },
  {
    id: 'uso',
    method: 'GET',
    path: '/uso',
    group: 'Conta e auditoria',
    title: 'Trilha de auditoria',
    desc: 'Cada requisição da conta (todas as chaves e a consulta web): rota, parâmetros, status, registros, créditos, duração e IP. Paginação por cursor.',
    cost: 'grátis',
    params: [
      { name: 'desde', in: 'query', type: 'datetime', desc: 'ISO 8601.' },
      { name: 'ate', in: 'query', type: 'datetime', desc: 'ISO 8601.' },
      { name: 'endpoint', in: 'query', type: 'string', desc: 'Parte da rota, ex.: precos.' },
      { name: 'status', in: 'query', type: 'integer', desc: 'Status HTTP.' },
      { name: 'chave', in: 'query', type: 'string', desc: 'Prefixo da chave (fipe_xxxxxxxx).' },
      { name: 'limite', in: 'query', type: 'integer', desc: '1 a 200 (padrão 50).' },
      { name: 'cursor', in: 'query', type: 'string', desc: 'proximo_cursor da página anterior.' },
    ],
    curl: `curl -G ${BASE_URL}/uso -H "Authorization: Bearer $FIPE_API_KEY" -d endpoint=precos`,
    response: {
      itens: [
        {
          request_id: 'req_q3k1…',
          data: '2026-11-28T14:02:11.000Z',
          origem: 'API',
          chave: { nome: 'Produção', prefixo: 'fipe_1a2b3c4d' },
          metodo: 'GET',
          endpoint: 'GET /v1/precos/{codigo_fipe}',
          parametros: { codigo_fipe: '005340-6', ano_modelo: 2014, referencia: 339 },
          status: 200,
          erro: null,
          registros: 1,
          creditos: 1,
          duracao_ms: 41,
          ip: '203.0.113.7',
        },
      ],
      proximo_cursor: null,
    },
  },
];

export const ERRORS: [number, string, string][] = [
  [400, 'invalid_codigo_fipe / invalid_tipo / invalid_param', 'Parâmetro inválido. A mensagem diz qual.'],
  [400, 'missing_filter', 'Busca sem q e sem nenhum filtro.'],
  [401, 'missing_api_key / invalid_api_key', 'Chave ausente, errada ou revogada.'],
  [402, 'insufficient_credits', 'Saldo zerado. O corpo traz credits e required.'],
  [404, 'not_found', 'Código/ano sem preço no mês pedido.'],
  [429, 'rate_limited', 'Mais de 120 requisições por minuto na mesma chave. Respeite o Retry-After.'],
  [503, 'upstream_unavailable', 'Base temporariamente indisponível. Tente de novo em instantes.'],
];

function schemaOf(type: string): any {
  if (type === 'boolean') return { type: 'boolean' };
  if (type === 'integer') return { type: 'integer' };
  if (type === 'number') return { type: 'number' };
  if (type === 'datetime') return { type: 'string', format: 'date-time' };
  if (type === 'integer|0km') return { oneOf: [{ type: 'integer' }, { type: 'string', enum: ['0km'] }] };
  if (type === 'object[]') return { type: 'array', items: { type: 'object', properties: { codigo_fipe: { type: 'string' }, ano_modelo: { oneOf: [{ type: 'integer' }, { type: 'string' }] } } } };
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
        ...Object.fromEntries([...new Set(ERRORS.map((e) => e[0]))].map((s) => [String(s), { $ref: '#/components/responses/Error' }])),
      },
    };
    if (body.length)
      op.requestBody = {
        required: true,
        content: {
          'application/json': {
            schema: { type: 'object', required: body.filter((p) => p.required).map((p) => p.name), properties: Object.fromEntries(body.map((p) => [p.name, { ...schemaOf(p.type), description: p.desc }])) },
          },
        },
      };
    paths[ep.path] = { ...(paths[ep.path] ?? {}), [ep.method.toLowerCase()]: op };
    if (ep.id === 'busca')
      paths[ep.path].post = {
        ...op,
        operationId: 'busca_post',
        parameters: [],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', description: 'Mesmos campos da versão GET.' } } } },
      };
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'FIPE Data API',
      version: '1.0.0',
      description: 'Preços e histórico da Tabela FIPE (carros, motos e caminhões) por código FIPE, por busca e em lote.',
    },
    servers: [{ url: BASE_URL }],
    security: [{ bearer: [] }],
    tags: ['Preços', 'Busca', 'Catálogo', 'Conta e auditoria'].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: { bearer: { type: 'http', scheme: 'bearer', description: 'API key gerada no painel (fipe_…). Também aceita o header x-api-key.' } },
      responses: {
        Error: {
          description: 'Erro',
          content: {
            'application/json': {
              schema: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, request_id: { type: 'string' } } } } },
            },
          },
        },
      },
    },
  };
}
