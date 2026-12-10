import React, { useMemo } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PillSelect, SelectOption } from '../ui/PillSelect';

export interface DepletionMedicineOption {
  readonly medicine: string;
  readonly facility: string;
  readonly stock: number;
  readonly daily: number;
  readonly lead: number;
  readonly safety: number;
}

export interface StockDepletionChartProps {
  readonly selectedMedicine: DepletionMedicineOption;
  readonly options: readonly DepletionMedicineOption[];
  readonly onSelectMedicine: (medicine: string) => void;
  readonly simStock: number;
  readonly simDemand: number;
  readonly simLead: number;
}

interface DepletionPoint {
  readonly dateLabel: string;
  readonly historical: number | null;
  readonly projected: number | null;
  readonly safety: number;
}

interface DepletionTooltipProps {
  readonly active?: boolean;
  readonly payload?: ReadonlyArray<{ readonly payload: DepletionPoint }>;
  readonly dailyDemand: number;
}

const DepletionTooltip: React.FC<DepletionTooltipProps> = ({ active, payload, dailyDemand }) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const stockVal = pt.projected ?? pt.historical ?? 0;
  const isBelowSafety = stockVal < pt.safety;

  return (
    <div className="rounded-DEFAULT bg-light-surface-container-lowest/95 backdrop-blur-xl border border-light-outline-variant/60 shadow-lg p-3 min-w-[200px] text-body-sm">
      <div className="flex items-center justify-between gap-3 pb-1.5 mb-1.5 border-b border-light-outline-variant/40">
        <span className="font-title text-title-md text-light-on-surface">{pt.dateLabel}</span>
        <span
          className={`px-2 py-0.5 rounded-full text-label-sm font-medium ${
            stockVal === 0
              ? 'bg-light-error-container text-light-on-error-container'
              : isBelowSafety
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-success-container text-on-success-container'
          }`}
        >
          {stockVal === 0 ? 'Zero Stock' : isBelowSafety ? 'Below Safety' : 'Safe Buffer'}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex justify-between gap-4">
          <span className="text-light-on-surface-variant">Stock Level</span>
          <span className="font-mono tabular-nums font-semibold text-light-on-surface">
            {stockVal.toLocaleString()} units
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-light-on-surface-variant">Safety Threshold</span>
          <span className="font-mono tabular-nums text-accent">{pt.safety} units</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-light-on-surface-variant">Daily Burn</span>
          <span className="font-mono tabular-nums text-light-on-surface-variant">
            {dailyDemand} units/day
          </span>
        </div>
      </div>
    </div>
  );
};

export const StockDepletionChart: React.FC<StockDepletionChartProps> = ({
  selectedMedicine,
  options,
  onSelectMedicine,
  simStock,
  simDemand,
  simLead,
}) => {
  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const daysRemaining = simDemand > 0 ? simStock / simDemand : 99;
  const isCritical = daysRemaining < simLead;

  const data: DepletionPoint[] = useMemo(() => {
    const offsets = [
      { label: 'Dec 01', deltaDays: -6, isHist: true, isProj: false },
      { label: 'Dec 03', deltaDays: -4, isHist: true, isProj: false },
      { label: 'Dec 05', deltaDays: -2, isHist: true, isProj: false },
      { label: 'Today', deltaDays: 0, isHist: true, isProj: true },
      { label: 'Dec 09', deltaDays: 2, isHist: false, isProj: true },
      { label: 'Dec 10', deltaDays: 3, isHist: false, isProj: true },
      { label: 'Dec 12', deltaDays: 5, isHist: false, isProj: true },
      { label: 'Dec 14', deltaDays: 7, isHist: false, isProj: true },
    ];

    return offsets.map((o) => {
      const val = Math.max(0, Math.round(simStock - simDemand * o.deltaDays));
      return {
        dateLabel: o.label,
        historical: o.isHist ? val : null,
        projected: o.isProj ? val : null,
        safety: selectedMedicine.safety,
      };
    });
  }, [simStock, simDemand, selectedMedicine.safety]);

  const stockoutDay = Math.ceil(daysRemaining);
  const stockoutBadgeText =
    daysRemaining <= 7
      ? `Stockout: Dec ${String(7 + stockoutDay).padStart(2, '0')}`
      : 'Safe > 7 Days';

  return (
    <article className="lg:col-span-7 bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 ms-card">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Predicted Stock Depletion
            </h2>
            <PillSelect
              ariaLabel="Select medicine for depletion chart"
              value={selectedMedicine.medicine}
              options={options.map((opt): SelectOption => ({
                value: opt.medicine,
                label: opt.medicine,
                subtitle: opt.facility,
              }))}
              onChange={onSelectMedicine}
            />
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
            {selectedMedicine.facility} · Safety stock: {selectedMedicine.safety} units · Lead time: {simLead} days
          </p>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-label-md whitespace-nowrap shrink-0 ${
            isCritical
              ? 'bg-light-error-container text-light-on-error-container'
              : daysRemaining < simLead + 3
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-success-container text-on-success-container'
          }`}
        >
          {stockoutBadgeText}
        </span>
      </header>

      <div className="w-full h-52">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
            <defs>
              <linearGradient id="depletionAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#DCEBFA" stopOpacity={0.85} />
                <stop offset="100%" stopColor="#FEE2E2" stopOpacity={0.22} />
              </linearGradient>
            </defs>

            <CartesianGrid stroke="#EEF1F0" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#4A5560', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#4A5560', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: '#005B59', strokeWidth: 1, strokeDasharray: '4 4' }}
              content={<DepletionTooltip dailyDemand={simDemand} />}
            />

            <ReferenceLine
              x="Today"
              stroke="#005B59"
              strokeDasharray="3 3"
              strokeOpacity={0.45}
            />
            <ReferenceLine
              y={selectedMedicine.safety}
              stroke="#E87D42"
              strokeWidth={1.5}
              strokeDasharray="5 5"
              label={{
                value: `Safety (${selectedMedicine.safety}u)`,
                position: 'insideTopRight',
                fill: '#B45309',
                fontSize: 10,
                fontWeight: 600,
              }}
            />

            <Area
              type="monotone"
              dataKey="historical"
              fill="url(#depletionAreaFill)"
              stroke="none"
              isAnimationActive={!prefersReducedMotion}
              animationDuration={500}
            />
            <Line
              type="monotone"
              dataKey="historical"
              stroke="#1D5A9A"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#1D5A9A', stroke: '#FFFFFF', strokeWidth: 1.5 }}
              activeDot={{ r: 6, fill: '#1D5A9A', stroke: '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={550}
            />
            <Line
              type="monotone"
              dataKey="projected"
              stroke={isCritical ? '#C83232' : '#005B59'}
              strokeWidth={2.5}
              strokeDasharray="6 4"
              dot={{
                r: 4,
                fill: '#FFFFFF',
                stroke: isCritical ? '#C83232' : '#005B59',
                strokeWidth: 2,
              }}
              activeDot={{
                r: 6,
                fill: isCritical ? '#C83232' : '#005B59',
                stroke: '#FFFFFF',
                strokeWidth: 2,
              }}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={650}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Simple Legend + Plain-English Insight */}
      <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/40 text-label-sm text-light-on-surface-variant">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-light-secondary" />
            Historical Stock
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`w-3 border-t-2 border-dashed ${isCritical ? 'border-light-error' : 'border-light-primary'}`} />
            Projected Depletion
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-accent" />
            Safety Threshold
          </span>
        </div>
        <span className="font-body text-body-sm text-light-on-surface">
          {isCritical
            ? `Depletes in ${daysRemaining.toFixed(1)}d (${(simLead - daysRemaining).toFixed(1)}d before ${simLead}d delivery)`
            : `Coverage (${daysRemaining.toFixed(1)}d) exceeds ${simLead}d supplier lead time`}
        </span>
      </footer>
    </article>
  );
};
