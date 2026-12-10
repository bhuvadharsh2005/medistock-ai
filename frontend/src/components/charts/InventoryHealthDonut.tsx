import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

export interface InventoryHealthDonutProps {
  readonly totalMedicines: string;
  readonly healthy: number;
  readonly low: number;
  readonly nearExpiry: number;
  readonly critical: number;
  readonly detailsTo: string;
}

interface DonutSlice {
  readonly name: string;
  readonly value: number;
  readonly color: string;
  readonly dotClass: string;
}

const DonutTooltip: React.FC<{
  readonly active?: boolean;
  readonly payload?: ReadonlyArray<{ readonly payload: DonutSlice }>;
  readonly total: number;
}> = ({ active, payload, total }) => {
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0].payload;
  const estCount = Math.round((slice.value / 100) * total);

  return (
    <div className="rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-lg px-3 py-2 text-body-sm">
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
        <span className="font-label text-label-md text-light-on-surface">{slice.name}</span>
      </div>
      <p className="font-mono text-label-sm text-light-on-surface-variant mt-0.5 tabular-nums">
        {slice.value}% (~{estCount} medicines)
      </p>
    </div>
  );
};

export const InventoryHealthDonut: React.FC<InventoryHealthDonutProps> = ({
  totalMedicines,
  healthy,
  low,
  nearExpiry,
  critical,
  detailsTo,
}) => {
  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const data: readonly DonutSlice[] = [
    { name: 'Healthy Inventory', value: healthy, color: '#0F7653', dotClass: 'bg-success' },
    { name: 'Low Stock', value: low, color: '#1D5A9A', dotClass: 'bg-light-secondary' },
    { name: 'Near Expiry', value: nearExpiry, color: '#E87D42', dotClass: 'bg-accent' },
    { name: 'Critical Stock', value: critical, color: '#C83232', dotClass: 'bg-light-error' },
  ];

  const numericTotal = parseInt(totalMedicines, 10) || 156;

  return (
    <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-5 ms-card">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface">Inventory Health</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Real-time batch distribution across {totalMedicines} medicines
          </p>
        </div>
        <Link to={detailsTo} className="font-label text-label-md text-light-primary hover:underline">
          Details
        </Link>
      </header>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div
          className="relative w-40 h-40 shrink-0 select-none"
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center text-center">
            <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {totalMedicines}
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">Medicines</span>
          </div>
          <div className="relative z-10 w-full h-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart style={{ outline: 'none' }}>
                <Pie
                  data={[...data]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={68}
                  paddingAngle={3}
                  cornerRadius={6}
                  stroke="none"
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={600}
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} style={{ outline: 'none' }} />
                  ))}
                </Pie>
                <Tooltip
                  wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                  content={<DonutTooltip total={numericTotal} />}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col gap-3">
          {data.map((item) => (
            <div key={item.name} className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${item.dotClass}`} />
                <span className="font-body text-body-md text-light-on-surface">{item.name}</span>
              </span>
              <span className="font-label text-label-lg text-light-on-surface tabular-nums">
                {item.value}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
};
