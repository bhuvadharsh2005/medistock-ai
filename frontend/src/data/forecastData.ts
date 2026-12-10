import { INITIAL_INVENTORY } from './mockData';

export type ForecastRange = '7d' | '30d' | '90d';

export interface ForecastPoint {
  readonly period: string;
  readonly dateLabel: string;
  readonly historical: number | null;
  readonly predicted: number | null;
  readonly isBoundary?: boolean;
  readonly currentInventory: number;
  readonly threshold: number;
}

export interface ForecastSeriesResult {
  readonly medicineId: string;
  readonly medicineName: string;
  readonly facilityLabel: string;
  readonly threshold: number;
  readonly currentInventory: number;
  readonly points: readonly ForecastPoint[];
  readonly isSimulatedDemo: true;
}

export interface ForecastInsights {
  readonly avgHistorical: number;
  readonly nextPeriodPredicted: number;
  readonly pctChange: number;
  readonly threshold: number;
  readonly highestPeriod: string;
  readonly highestValue: number;
  readonly exceedsThreshold: boolean;
}

const FACILITY_KEY_TO_NAME: Record<string, string> = {
  all: 'All 24 Facilities',
  metro: 'Metro General',
  stjude: 'St. Jude Regional',
  mercy: 'Mercy Valley',
  northside: 'Northside Hub',
};

// Deterministic period multipliers anchored to each medicine's real daily consumption
const RANGE_TEMPLATES: Record<
  ForecastRange,
  readonly {
    readonly period: string;
    readonly dateLabel: string;
    readonly histFactor: number | null;
    readonly predFactor: number | null;
    readonly isBoundary?: boolean;
  }[]
> = {
  '7d': [
    { period: 'Dec 04', dateLabel: 'Dec 04, 2026', histFactor: 0.92, predFactor: null },
    { period: 'Dec 05', dateLabel: 'Dec 05, 2026', histFactor: 1.04, predFactor: null },
    { period: 'Dec 06', dateLabel: 'Dec 06, 2026', histFactor: 0.96, predFactor: null },
    { period: 'Today', dateLabel: 'Dec 07, 2026', histFactor: 1.08, predFactor: 1.08, isBoundary: true },
    { period: 'Dec 08', dateLabel: 'Dec 08, 2026', histFactor: null, predFactor: 1.14 },
    { period: 'Dec 09', dateLabel: 'Dec 09, 2026', histFactor: null, predFactor: 1.06 },
    { period: 'Dec 10', dateLabel: 'Dec 10, 2026', histFactor: null, predFactor: 1.18 },
  ],
  '30d': [
    { period: 'Week 1', dateLabel: 'Nov 16, 2026', histFactor: 0.88, predFactor: null },
    { period: 'Week 2', dateLabel: 'Nov 23, 2026', histFactor: 0.98, predFactor: null },
    { period: 'Week 3', dateLabel: 'Nov 30, 2026', histFactor: 0.94, predFactor: null },
    { period: 'Today', dateLabel: 'Dec 07, 2026', histFactor: 1.12, predFactor: 1.12, isBoundary: true },
    { period: 'Week 5', dateLabel: 'Dec 14, 2026', histFactor: null, predFactor: 0.92 },
    { period: 'Week 6', dateLabel: 'Dec 21, 2026', histFactor: null, predFactor: 1.15 },
  ],
  '90d': [
    { period: 'Oct W1', dateLabel: 'Oct 05, 2026', histFactor: 0.82, predFactor: null },
    { period: 'Oct W3', dateLabel: 'Oct 19, 2026', histFactor: 0.90, predFactor: null },
    { period: 'Nov W1', dateLabel: 'Nov 02, 2026', histFactor: 0.96, predFactor: null },
    { period: 'Nov W3', dateLabel: 'Nov 16, 2026', histFactor: 1.02, predFactor: null },
    { period: 'Today', dateLabel: 'Dec 07, 2026', histFactor: 1.10, predFactor: 1.10, isBoundary: true },
    { period: 'Jan W1', dateLabel: 'Jan 04, 2027', histFactor: null, predFactor: 1.16 },
    { period: 'Jan W3', dateLabel: 'Jan 18, 2027', histFactor: null, predFactor: 1.22 },
  ],
};

export function getForecastSeries(
  range: ForecastRange,
  medicineId: string,
  facilityKey: string
): ForecastSeriesResult {
  const facilityName = FACILITY_KEY_TO_NAME[facilityKey] ?? 'All 24 Facilities';

  const matchingBatches = INITIAL_INVENTORY.filter((item) => {
    const matchMed = medicineId === 'all' || item.id === medicineId;
    const matchFac = facilityKey === 'all' || item.facility === facilityName;
    return matchMed && matchFac;
  });

  if (matchingBatches.length === 0) {
    const medName =
      medicineId === 'all'
        ? 'All Tracked Medicines'
        : INITIAL_INVENTORY.find((m) => m.id === medicineId)?.name ?? medicineId;
    return {
      medicineId,
      medicineName: medName,
      facilityLabel: facilityName,
      threshold: 0,
      currentInventory: 0,
      points: [],
      isSimulatedDemo: true,
    };
  }

  const totalDaily = matchingBatches.reduce((sum, b) => sum + b.daily, 0);
  const totalInventory = matchingBatches.reduce((sum, b) => sum + b.qty, 0);
  const periodDays = range === '7d' ? 1 : range === '30d' ? 7 : 14;
  const baselinePeriodDemand = totalDaily * periodDays;

  // Threshold anchored to safety-stock / lead-time coverage (approx. 85% of baseline capacity or 450 for network 30d)
  const threshold =
    medicineId === 'all' && facilityKey === 'all' && range === '30d'
      ? 450
      : Math.round(baselinePeriodDemand * 0.95);

  const medName =
    medicineId === 'all'
      ? 'All Tracked Medicines'
      : matchingBatches[0].name;

  const template = RANGE_TEMPLATES[range];
  const points: ForecastPoint[] = template.map((t) => ({
    period: t.period,
    dateLabel: t.dateLabel,
    historical: t.histFactor !== null ? Math.round(baselinePeriodDemand * t.histFactor) : null,
    predicted: t.predFactor !== null ? Math.round(baselinePeriodDemand * t.predFactor) : null,
    isBoundary: t.isBoundary,
    currentInventory: totalInventory,
    threshold,
  }));

  return {
    medicineId,
    medicineName: medName,
    facilityLabel: facilityName,
    threshold,
    currentInventory: totalInventory,
    points,
    isSimulatedDemo: true,
  };
}

export function computeForecastInsights(series: ForecastSeriesResult): ForecastInsights | null {
  if (series.points.length === 0) return null;

  const histValues = series.points
    .map((p) => p.historical)
    .filter((v): v is number => v !== null);
  const predPostBoundary = series.points.filter((p) => p.predicted !== null && !p.isBoundary);

  const avgHistorical =
    histValues.length > 0
      ? Math.round(histValues.reduce((a, b) => a + b, 0) / histValues.length)
      : 0;

  const nextPeriodPredicted =
    predPostBoundary.length > 0 && predPostBoundary[0].predicted !== null
      ? predPostBoundary[0].predicted
      : 0;

  const pctChange =
    avgHistorical > 0
      ? Number((((nextPeriodPredicted - avgHistorical) / avgHistorical) * 100).toFixed(1))
      : 0;

  let highestPeriod = series.points[0].period;
  let highestValue = 0;
  for (const p of series.points) {
    const val = Math.max(p.historical ?? 0, p.predicted ?? 0);
    if (val > highestValue) {
      highestValue = val;
      highestPeriod = p.period;
    }
  }

  const exceedsThreshold = series.points.some(
    (p) => p.predicted !== null && p.predicted > series.threshold
  );

  return {
    avgHistorical,
    nextPeriodPredicted,
    pctChange,
    threshold: series.threshold,
    highestPeriod,
    highestValue,
    exceedsThreshold,
  };
}
