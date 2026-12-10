import React, { useEffect, useMemo, useState } from 'react';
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
import {
  computeForecastInsights,
  ForecastPoint,
  ForecastRange,
  ForecastSeriesResult,
  getForecastSeries,
} from '../../data/forecastData';
import { INITIAL_INVENTORY } from '../../data/mockData';
import { apiClient } from '../../services/api';
import { MaterialIcon } from '../MaterialIcon';
import { PillSelect, SelectOption } from '../ui/PillSelect';

const CHART_FACILITY_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All 24 Facilities' },
  { value: 'metro', label: 'Metro General' },
  { value: 'stjude', label: 'St. Jude Regional' },
  { value: 'mercy', label: 'Mercy Valley' },
  { value: 'northside', label: 'Northside Hub' },
];

export interface MedicineDemandForecastChartProps {
  readonly facilityKey: string;
  readonly onFacilityChange?: (facilityKey: string) => void;
  readonly range?: ForecastRange;
  readonly onRangeChange?: (range: ForecastRange) => void;
}

interface CustomTooltipProps {
  readonly active?: boolean;
  readonly payload?: ReadonlyArray<{ readonly payload: ForecastPoint }>;
  readonly medicineName: string;
  readonly facilityLabel: string;
  readonly avgHistorical: number;
}

const ForecastTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  medicineName,
  facilityLabel,
  avgHistorical,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const activeValue = point.predicted ?? point.historical ?? 0;
  const diffFromAvg =
    avgHistorical > 0
      ? Number((((activeValue - avgHistorical) / avgHistorical) * 100).toFixed(1))
      : 0;
  const aboveThreshold = activeValue > point.threshold;

  return (
    <div className="rounded-DEFAULT bg-light-surface-container-lowest/95 backdrop-blur-xl border border-light-outline-variant/60 shadow-lg p-3.5 min-w-[230px] text-body-sm">
      <div className="flex items-center justify-between gap-3 pb-2 mb-2 border-b border-light-outline-variant/40">
        <div>
          <p className="font-title text-title-md text-light-on-surface">{point.period}</p>
          <p className="text-label-sm text-light-on-surface-variant">{point.dateLabel}</p>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-label-sm font-medium ${
            aboveThreshold
              ? 'bg-light-error-container text-light-on-error-container'
              : 'bg-success-container text-on-success-container'
          }`}
        >
          {aboveThreshold ? 'Above Threshold' : 'Within Buffer'}
        </span>
      </div>

      <p className="text-label-sm text-light-on-surface-variant mb-2 truncate">
        {medicineName} · {facilityLabel}
      </p>

      <div className="flex flex-col gap-1.5">
        {point.historical !== null && (
          <div className="flex justify-between gap-4">
            <span className="flex items-center gap-1.5 text-light-on-surface-variant">
              <span className="w-2 h-2 rounded-full bg-light-secondary" />
              Historical Demand
            </span>
            <span className="font-mono tabular-nums font-semibold text-light-on-surface">
              {point.historical.toLocaleString()} units
            </span>
          </div>
        )}
        {point.predicted !== null && (
          <div className="flex justify-between gap-4">
            <span className="flex items-center gap-1.5 text-light-on-surface-variant">
              <span className="w-2 h-2 rounded-full bg-light-primary" />
              Predicted Demand
            </span>
            <span className="font-mono tabular-nums font-semibold text-light-primary">
              {point.predicted.toLocaleString()} units
            </span>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <span className="text-light-on-surface-variant">Stockout Threshold</span>
          <span className="font-mono tabular-nums text-accent font-medium">
            {point.threshold.toLocaleString()} units
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-light-on-surface-variant">vs. Historical Avg</span>
          <span
            className={`font-mono tabular-nums font-medium ${
              diffFromAvg > 0 ? 'text-warning' : 'text-success'
            }`}
          >
            {diffFromAvg > 0 ? `+${diffFromAvg}%` : `${diffFromAvg}%`}
          </span>
        </div>
        <div className="flex justify-between gap-4 pt-1.5 mt-1 border-t border-light-outline-variant/40">
          <span className="text-light-on-surface-variant">Current Inventory</span>
          <span className="font-mono tabular-nums font-medium text-light-on-surface">
            {point.currentInventory.toLocaleString()} units
          </span>
        </div>
      </div>
    </div>
  );
};

export const MedicineDemandForecastChart: React.FC<MedicineDemandForecastChartProps> = ({
  facilityKey,
  onFacilityChange,
  range: controlledRange,
  onRangeChange,
}) => {
  const [internalRange, setInternalRange] = useState<ForecastRange>('30d');
  const range = controlledRange ?? internalRange;
  const setRange = (next: ForecastRange) => {
    setInternalRange(next);
    onRangeChange?.(next);
  };
  const [medicineId, setMedicineId] = useState<string>('all');
  const [showHistorical, setShowHistorical] = useState(true);
  const [showPredicted, setShowPredicted] = useState(true);
  const [showThreshold, setShowThreshold] = useState(true);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const fallbackSeries = useMemo(
    () => getForecastSeries(range, medicineId, facilityKey),
    [range, medicineId, facilityKey]
  );
  const [liveSeries, setLiveSeries] = useState<ForecastSeriesResult | null>(null);
  const [liveMape, setLiveMape] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const horizon = range.toUpperCase() as '7D' | '30D' | '90D';
    const facLabel = CHART_FACILITY_OPTIONS.find((f) => f.value === facilityKey)?.label;
    const medName =
      medicineId === 'all' ? undefined : INITIAL_INVENTORY.find((m) => m.id === medicineId)?.name;

    apiClient
      .getForecast(horizon, facilityKey === 'all' ? undefined : facLabel, medName)
      .then((res) => {
        if (!active || !res.points || res.points.length === 0) return;
        const mapped: ForecastPoint[] = res.points.map((p, idx) => ({
          period: p.period,
          dateLabel: fallbackSeries.points[idx]?.dateLabel ?? p.period,
          historical: p.historical,
          predicted: p.predicted,
          threshold: p.threshold,
          currentInventory: p.inventory ?? fallbackSeries.points[idx]?.currentInventory ?? 0,
          stockoutRisk: (p.predicted ?? p.historical ?? 0) > p.threshold ? 'High' : 'Low',
          isBoundary: p.period === 'Today',
        }));
        setLiveMape(res.metrics?.mape ?? null);
        setLiveSeries({
          ...fallbackSeries,
          threshold: res.threshold_units,
          points: mapped,
        });
      })
      .catch(() => {
        if (active) {
          setLiveSeries(null);
          setLiveMape(null);
        }
      });
    return () => {
      active = false;
    };
  }, [range, medicineId, facilityKey, fallbackSeries]);

  const series = liveSeries ?? fallbackSeries;

  const insights = useMemo(() => computeForecastInsights(series), [series]);

  const medicineOptions: readonly SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'All Medicines' },
      ...INITIAL_INVENTORY.map((m) => ({
        value: m.id,
        label: m.name,
        subtitle: m.facility,
      })),
    ],
    []
  );

  const nothingVisible = !showHistorical && !showPredicted && !showThreshold;

  return (
    <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 ms-card">
      {/* Header + Controls */}
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Medicine Demand Forecast
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                {liveSeries
                  ? liveMape !== null
                    ? `Ridge ML · MAPE ${liveMape}%`
                    : 'Ridge ML Forecast'
                  : 'Simulated Demo Data'}
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
              Historical consumption vs. AI-predicted demand &amp; stockout threshold
            </p>
          </div>

          {/* Time Range Selector */}
          <div
            role="group"
            aria-label="Forecast time range"
            className="inline-flex items-center p-0.5 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40"
          >
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-full font-label text-label-md transition-all duration-150 ${
                  range === r
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm font-semibold'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {r === '7d' ? '7D' : r === '30d' ? '30D' : '90D'}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Row + Clickable Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <PillSelect
              ariaLabel="Filter forecast by medicine"
              value={medicineId}
              options={medicineOptions}
              onChange={setMedicineId}
            />

            {onFacilityChange && (
              <PillSelect
                ariaLabel="Filter forecast by facility"
                value={facilityKey}
                options={CHART_FACILITY_OPTIONS}
                onChange={onFacilityChange}
              />
            )}
          </div>

          {/* Interactive Clickable Legend */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowHistorical((v) => !v)}
              aria-pressed={showHistorical}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-full transition-opacity duration-150 ${
                showHistorical ? 'opacity-100' : 'opacity-40 line-through'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-light-secondary" />
              <span className="font-label text-label-md text-light-on-surface-variant">Historical</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPredicted((v) => !v)}
              aria-pressed={showPredicted}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-full transition-opacity duration-150 ${
                showPredicted ? 'opacity-100' : 'opacity-40 line-through'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-light-primary" />
              <span className="font-label text-label-md text-light-on-surface-variant">Predicted</span>
            </button>
            <button
              type="button"
              onClick={() => setShowThreshold((v) => !v)}
              aria-pressed={showThreshold}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-full transition-opacity duration-150 ${
                showThreshold ? 'opacity-100' : 'opacity-40 line-through'
              }`}
            >
              <span className="w-3 border-t-2 border-dashed border-accent" />
              <span className="font-label text-label-md text-light-on-surface-variant">Threshold</span>
            </button>
          </div>
        </div>
      </header>

      {/* Recharts Interactive Visualization */}
      {series.points.length === 0 || nothingVisible ? (
        <div className="h-56 rounded-md bg-light-surface-container-low/50 border border-light-outline-variant/40 flex flex-col items-center justify-center text-center p-6 gap-2">
          <MaterialIcon name="insights" className="text-[28px] text-light-on-surface-variant" />
          <p className="font-title text-title-md text-light-on-surface">
            {nothingVisible
              ? 'All chart series are hidden'
              : 'No forecast data for this selection'}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant max-w-sm">
            {nothingVisible
              ? 'Click Historical, Predicted, or Threshold in the legend above to display forecast series.'
              : `${series.medicineName} has no tracked batch records at ${series.facilityLabel}.`}
          </p>
        </div>
      ) : (
        <div className="w-full h-56">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={[...series.points]} margin={{ top: 14, right: 16, left: -12, bottom: 4 }}>
              <defs>
                <linearGradient id="rechartsForecastFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#DCEBFA" stopOpacity={0.85} />
                  <stop offset="100%" stopColor="#DCEBFA" stopOpacity={0.05} />
                </linearGradient>
              </defs>

              <CartesianGrid stroke="#EEF1F0" strokeDasharray="3 3" vertical={false} />

              <XAxis
                dataKey="period"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#4A5560', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
                dy={6}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#4A5560', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
                width={48}
              />

              <Tooltip
                cursor={{ stroke: '#005B59', strokeWidth: 1, strokeDasharray: '4 4' }}
                content={
                  <ForecastTooltip
                    medicineName={series.medicineName}
                    facilityLabel={series.facilityLabel}
                    avgHistorical={insights?.avgHistorical ?? 0}
                  />
                }
              />

              {/* Today Forecast Boundary */}
              <ReferenceLine
                x="Today"
                stroke="#005B59"
                strokeDasharray="3 3"
                strokeOpacity={0.45}
                label={{
                  value: 'Today',
                  position: 'top',
                  fill: '#005B59',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />

              {/* Stockout Threshold Horizontal Line */}
              {showThreshold && (
                <ReferenceLine
                  y={series.threshold}
                  stroke="#E87D42"
                  strokeWidth={1.5}
                  strokeDasharray="5 5"
                  label={{
                    value: `Threshold (${series.threshold})`,
                    position: 'insideTopRight',
                    fill: '#B45309',
                    fontSize: 10,
                    fontWeight: 600,
                  }}
                />
              )}

              {/* Historical Area + Solid Blue Line */}
              {showHistorical && (
                <Area
                  type="monotone"
                  dataKey="historical"
                  fill="url(#rechartsForecastFill)"
                  stroke="none"
                  connectNulls={false}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={650}
                  animationEasing="ease-out"
                />
              )}
              {showHistorical && (
                <Line
                  type="monotone"
                  dataKey="historical"
                  stroke="#1D5A9A"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#1E242B', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#1D5A9A', stroke: '#FFFFFF', strokeWidth: 2 }}
                  connectNulls={false}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={650}
                  animationEasing="ease-out"
                />
              )}

              {/* Predicted Dashed Teal Line */}
              {showPredicted && (
                <Line
                  type="monotone"
                  dataKey="predicted"
                  stroke="#005B59"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={{ r: 4.5, fill: '#FFFFFF', stroke: '#005B59', strokeWidth: 2 }}
                  activeDot={{ r: 6.5, fill: '#005B59', stroke: '#FFFFFF', strokeWidth: 2 }}
                  connectNulls={false}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={750}
                  animationEasing="ease-out"
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Compact Forecasting Insights Strip */}
      {insights && (
        <footer className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-light-outline-variant/40">
          <div>
            <p className="text-label-sm text-light-on-surface-variant">Avg Historical</p>
            <p className="font-title text-title-md text-light-on-surface tabular-nums">
              {insights.avgHistorical.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-label-sm text-light-on-surface-variant">Next Period</p>
            <p className="font-title text-title-md text-light-primary tabular-nums">
              {insights.nextPeriodPredicted.toLocaleString()}{' '}
              <span
                className={`text-label-sm ${
                  insights.pctChange > 0 ? 'text-warning' : 'text-success'
                }`}
              >
                ({insights.pctChange > 0 ? `+${insights.pctChange}%` : `${insights.pctChange}%`})
              </span>
            </p>
          </div>
          <div>
            <p className="text-label-sm text-light-on-surface-variant">Threshold</p>
            <p className="font-title text-title-md text-accent tabular-nums">
              {insights.threshold.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-label-sm text-light-on-surface-variant">Peak Period</p>
            <p className="font-title text-title-md text-light-on-surface tabular-nums">
              {insights.highestPeriod} ({insights.highestValue.toLocaleString()})
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 flex items-center sm:justify-end">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-label-sm font-medium whitespace-nowrap ${
                insights.exceedsThreshold
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-success-container text-on-success-container'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  insights.exceedsThreshold ? 'bg-warning' : 'bg-success'
                }`}
              />
              {insights.exceedsThreshold ? 'Exceeds Threshold' : 'Within Buffer'}
            </span>
          </div>
        </footer>
      )}
    </article>
  );
};
