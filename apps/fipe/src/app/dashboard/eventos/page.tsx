import { AuditTable } from '@/components/AuditTable';

export const dynamic = 'force-dynamic';

export default function EventosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-[26px]">Eventos da conta</h1>
        <p className="text-sm text-fog">Logins, criação e revogação de chaves e ajustes de crédito, com IP.</p>
      </div>
      <AuditTable />
    </div>
  );
}
