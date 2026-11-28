'use client';

import { useEffect, useState } from 'react';

type Stats = {
  credits: number;
  activeKeys: number;
  requests30d: number;
  credits30d: number;
  results30d: number;
  daily: { dia: string; requisicoes: number; creditos: number }[];
};

const nf = new Intl.NumberFormat('pt-BR');

export function UsageOverview() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    fetch('/api/stats')
      .then((r) => r.json())
      .then(setS)
      .catch(() => {});
  }, []);

  const days: { key: string; label: string; creditos: number; requisicoes: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const hit = s?.daily.find((x) => String(x.dia).slice(0, 10) === key);
    days.push({ key, label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' }), creditos: hit?.creditos ?? 0, requisicoes: hit?.requisicoes ?? 0 });
  }
  const max = Math.max(1, ...days.map((d) => d.creditos));

  const cards: [string, number | undefined][] = [
    ['Créditos disponíveis', s?.credits],
    ['Requisições (30 dias)', s?.requests30d],
    ['Créditos usados (30 dias)', s?.credits30d],
    ['Chaves ativas', s?.activeKeys],
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, v]) => (
          <div key={label} className="card p-4">
            <div className="text-[12px] text-ash">{label}</div>
            <div className="display mt-1.5 text-[26px]">{v == null ? '—' : nf.format(v)}</div>
          </div>
        ))}
      </div>
      <div className="card p-4">
        <div className="flex items-baseline justify-between">
          <div className="text-[13px] text-mist" style={{ fontWeight: 510 }}>
            Créditos por dia
          </div>
          <div className="mono text-[11px] text-ash">últimos 30 dias · UTC</div>
        </div>
        <div className="mt-4 flex h-32 items-end gap-[3px]" role="img" aria-label="Gráfico de créditos usados por dia">
          {days.map((d) => (
            <div key={d.key} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full rounded-sm bg-brand/80 transition group-hover:bg-brand"
                style={{ height: `${d.creditos ? Math.max(3, (d.creditos / max) * 100) : 1}%`, opacity: d.creditos ? 1 : 0.25 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded border border-graphite bg-obsidian px-2 py-1 text-[11px] text-mist group-hover:block">
                {d.label}: {nf.format(d.creditos)} créditos · {nf.format(d.requisicoes)} req.
              </div>
            </div>
          ))}
        </div>
        <div className="mono mt-1.5 flex justify-between text-[10.5px] text-ash">
          <span>{days[0].label}</span>
          <span>hoje</span>
        </div>
      </div>
    </div>
  );
}
