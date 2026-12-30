import { Consulta } from '@/components/Consulta';

export const dynamic = 'force-dynamic';

export default function ConsultaPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-[26px]">Consulta</h1>
        <p className="mt-1 text-[14px] text-fog">
          Encontre um veículo pelo catálogo ou pelo nome e veja o preço e o histórico. Consultar pelo painel não gasta créditos.
        </p>
      </div>
      <Consulta />
    </div>
  );
}
