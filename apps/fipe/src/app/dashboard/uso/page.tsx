import { RequestsTable } from '@/components/RequestsTable';

export const dynamic = 'force-dynamic';

export default function UsoPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-[26px]">Uso e auditoria</h1>
        <p className="mt-1 text-[14px] text-fog">
          Cada requisição de dados da conta, pela API e pela consulta no painel: rota, filtros, registros, créditos, status e IP. Clique numa
          linha para ver os detalhes.
        </p>
      </div>
      <RequestsTable />
    </div>
  );
}
