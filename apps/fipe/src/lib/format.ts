// Registro cru do backfill (fipe_precos) → JSON público e estável da API v1.

export const TIPOS = ['carros', 'motos', 'caminhoes'] as const;
export const TIPO_NOME: Record<number, string> = { 1: 'carros', 2: 'motos', 3: 'caminhoes' };
export const ZERO_KM = 32000;

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export type Ref = { codigo: number; mes: string };

export function preco(r: any) {
  const zero = r.ano_modelo === ZERO_KM;
  return {
    codigo_fipe: r.codigo_fipe,
    tipo: TIPO_NOME[r.tipo] ?? null,
    marca: { codigo: r.marca, nome: r.marca_nome },
    modelo: { codigo: r.modelo, nome: r.modelo_nome },
    ano_modelo: zero ? null : r.ano_modelo,
    zero_km: zero,
    ano_codigo: r.ano,
    combustivel: r.combustivel,
    sigla_combustivel: r.sigla_combustivel,
    valor: r.valor == null ? null : Number(r.valor),
    valor_formatado: r.valor == null ? null : brl.format(Number(r.valor)),
    referencia: r.ref ? { codigo: r.ref, mes: (r.mes_referencia ?? '').trim().replace(' de ', '/') } : undefined,
    autenticacao: r.autenticacao ?? null,
  };
}

// Item de catálogo sem preço (usado nas rotas grátis de navegação).
export function anoSemPreco(r: any) {
  const zero = r.ano_modelo === ZERO_KM;
  return {
    ano_codigo: r.ano,
    ano_modelo: zero ? null : r.ano_modelo,
    zero_km: zero,
    combustivel: r.combustivel,
    codigo_fipe: r.codigo_fipe,
  };
}

export function tipoParam(v: string | null | undefined): string | null {
  if (!v) return null;
  const t = v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return (TIPOS as readonly string[]).includes(t) ? t : null;
}
