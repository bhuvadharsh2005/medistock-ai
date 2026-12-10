import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { MedicineDemandForecastChart } from '../components/charts/MedicineDemandForecastChart';
import { InventoryHealthDonut } from '../components/charts/InventoryHealthDonut';
import { ForecastRange } from '../data/forecastData';
import { PillSelect, SelectOption } from '../components/ui/PillSelect';
import { GlobalSearchInput } from '../components/ui/GlobalSearchInput';
import {
  apiClient,
  type BackendActivityEvent,
  type BackendDashboardSummary,
  type BackendRiskItem,
} from '../services/api';

type DateRangeKey = 'Dec 07, 2026' | 'Last 7 Days' | 'Last 30 Days';

interface FacilityDashboardData {
  readonly label: string;
  readonly facilities: string;
  readonly facilityDelta: string;
  readonly medicines: string;
  readonly healthPct: string;
  readonly risks: Record<DateRangeKey, { count: string; critical: string; subtitle: string }>;
  readonly expiry: Record<DateRangeKey, { count: string; units: string; subtitle: string }>;
  readonly donut: { healthy: number; low: number; nearExpiry: number; critical: number };
  readonly aiOpportunity: {
    saved: string;
    headline: string;
    body: string;
  };
}

const FACILITY_DATA: Record<string, FacilityDashboardData> = {
  all: {
    label: 'All',
    facilities: '24',
    facilityDelta: '+2 active',
    medicines: '156',
    healthPct: '94.8% ok',
    risks: {
      'Dec 07, 2026': { count: '08', critical: '3 critical', subtitle: 'Within 7-day lead time' },
      'Last 7 Days': { count: '06', critical: '2 critical', subtitle: 'Flagged in past 7 days' },
      'Last 30 Days': { count: '14', critical: '4 critical', subtitle: '30-day shortage events' },
    },
    expiry: {
      'Dec 07, 2026': { count: '12', units: '1,480 units', subtitle: 'Expiring within 30 days' },
      'Last 7 Days': { count: '04', units: '420 units', subtitle: 'Expiring within 7 days' },
      'Last 30 Days': { count: '12', units: '1,480 units', subtitle: 'Expiring within 30 days' },
    },
    donut: { healthy: 72, low: 13, nearExpiry: 10, critical: 5 },
    aiOpportunity: {
      saved: '+$42.8k saved',
      headline: 'Redistribute 340 surplus units before expiry',
      body: 'Your healthcare network has an opportunity to reduce medicine wastage by redistributing surplus inventory across 4 nearby facilities.',
    },
  },
  metro: {
    label: 'Metro General',
    facilities: '01',
    facilityDelta: 'Acute',
    medicines: '64',
    healthPct: '64.0% ok',
    risks: {
      'Dec 07, 2026': { count: '03', critical: '2 critical', subtitle: 'Metro General lead-time risks' },
      'Last 7 Days': { count: '02', critical: '1 critical', subtitle: 'Past 7d at Metro General' },
      'Last 30 Days': { count: '05', critical: '2 critical', subtitle: 'Past 30d at Metro General' },
    },
    expiry: {
      'Dec 07, 2026': { count: '04', units: '310 units', subtitle: 'Metro General near-expiry' },
      'Last 7 Days': { count: '01', units: '90 units', subtitle: 'Expiring in 7d at Metro' },
      'Last 30 Days': { count: '04', units: '310 units', subtitle: 'Expiring in 30d at Metro' },
    },
    donut: { healthy: 58, low: 20, nearExpiry: 12, critical: 10 },
    aiOpportunity: {
      saved: '+$14.2k saved',
      headline: 'Receive 25u Insulin Glargine from St. Jude',
      body: 'Metro General can prevent a 3-day critical Insulin stockout via an 18-minute cold-chain transfer from St. Jude Regional.',
    },
  },
  stjude: {
    label: 'St. Jude',
    facilities: '01',
    facilityDelta: 'Hub',
    medicines: '78',
    healthPct: '94.0% ok',
    risks: {
      'Dec 07, 2026': { count: '01', critical: '0 critical', subtitle: 'St. Jude Regional buffer ok' },
      'Last 7 Days': { count: '01', critical: '0 critical', subtitle: 'Past 7d at St. Jude' },
      'Last 30 Days': { count: '02', critical: '0 critical', subtitle: 'Past 30d at St. Jude' },
    },
    expiry: {
      'Dec 07, 2026': { count: '03', units: '240 units', subtitle: 'St. Jude near-expiry' },
      'Last 7 Days': { count: '01', units: '45 units', subtitle: 'Expiring in 7d at St. Jude' },
      'Last 30 Days': { count: '03', units: '240 units', subtitle: 'Expiring in 30d at St. Jude' },
    },
    donut: { healthy: 80, low: 10, nearExpiry: 8, critical: 2 },
    aiOpportunity: {
      saved: '+$11.5k saved',
      headline: 'Share 60 surplus Insulin units with Metro',
      body: 'St. Jude Regional holds 18 surplus batches and can safely donate 25u Insulin Glargine while keeping a 14-day buffer.',
    },
  },
  mercy: {
    label: 'Mercy Valley',
    facilities: '01',
    facilityDelta: 'Clinic',
    medicines: '42',
    healthPct: '79.0% ok',
    risks: {
      'Dec 07, 2026': { count: '02', critical: '1 critical', subtitle: 'Mercy Valley lead-time risks' },
      'Last 7 Days': { count: '02', critical: '1 critical', subtitle: 'Past 7d at Mercy Valley' },
      'Last 30 Days': { count: '04', critical: '1 critical', subtitle: 'Past 30d at Mercy Valley' },
    },
    expiry: {
      'Dec 07, 2026': { count: '03', units: '520 units', subtitle: 'Mercy Valley near-expiry' },
      'Last 7 Days': { count: '02', units: '190 units', subtitle: 'Ceftriaxone expiring Dec 13' },
      'Last 30 Days': { count: '03', units: '520 units', subtitle: 'Expiring in 30d at Mercy' },
    },
    donut: { healthy: 64, low: 14, nearExpiry: 16, critical: 6 },
    aiOpportunity: {
      saved: '+$9.8k saved',
      headline: 'Route 80 Ceftriaxone vials before Dec 13',
      body: 'Mercy Valley can prevent expiry waste of Batch B-2026-882 by transferring 80 surplus vials to Northside Hub.',
    },
  },
  northside: {
    label: 'Northside Hub',
    facilities: '01',
    facilityDelta: 'Depot',
    medicines: '88',
    healthPct: '98.0% ok',
    risks: {
      'Dec 07, 2026': { count: '02', critical: '0 critical', subtitle: 'Northside Hub stock healthy' },
      'Last 7 Days': { count: '01', critical: '0 critical', subtitle: 'Past 7d at Northside Hub' },
      'Last 30 Days': { count: '03', critical: '1 critical', subtitle: 'Past 30d at Northside Hub' },
    },
    expiry: {
      'Dec 07, 2026': { count: '02', units: '410 units', subtitle: 'Northside Hub near-expiry' },
      'Last 7 Days': { count: '00', units: '0 units', subtitle: 'No 7d expiry at Northside' },
      'Last 30 Days': { count: '02', units: '410 units', subtitle: 'Expiring in 30d at Northside' },
    },
    donut: { healthy: 86, low: 8, nearExpiry: 5, critical: 1 },
    aiOpportunity: {
      saved: '+$7.3k saved',
      headline: 'Absorb 80 near-expiry Ceftriaxone vials',
      body: 'Northside Pharmacy Hub consumes 48u/day and can utilize Mercy Valley surplus before expiry with 100% FEFO efficiency.',
    },
  },
};

const DASHBOARD_ALERTS = [
  {
    medicine: 'Insulin Glargine 100U/mL',
    facility: 'Metro General',
    risk: 'Stockout',
    riskColor: 'text-light-error',
    daysLeft: '3 days',
    status: 'Critical' as const,
    windows: ['Dec 07, 2026', 'Last 7 Days', 'Last 30 Days'] as DateRangeKey[],
  },
  {
    medicine: 'Ceftriaxone 1g Vial',
    facility: 'Mercy Valley',
    risk: 'Near Expiry',
    riskColor: 'text-warning',
    daysLeft: '6 days',
    status: 'Action Due' as const,
    windows: ['Dec 07, 2026', 'Last 7 Days', 'Last 30 Days'] as DateRangeKey[],
  },
  {
    medicine: 'Epinephrine 1mg/mL',
    facility: 'St. Jude Regional',
    risk: 'Transfer Ready',
    riskColor: 'text-light-primary',
    daysLeft: '9 days',
    status: 'Matched' as const,
    windows: ['Dec 07, 2026', 'Last 30 Days'] as DateRangeKey[],
  },
  {
    medicine: 'Heparin Sodium 5000U',
    facility: 'Northside Hub',
    risk: 'Buffer Check',
    riskColor: 'text-light-secondary',
    daysLeft: '28 days',
    status: 'Matched' as const,
    windows: ['Last 30 Days'] as DateRangeKey[],
  },
];

const NETWORK_ACTIVITY = [
  {
    type: 'Inventory Update',
    color: 'text-light-primary',
    time: '12m ago',
    facility: 'Northside Hub',
    message: 'Northside Hub logged +420 units of Amoxicillin 500mg.',
    windows: ['Dec 07, 2026', 'Last 7 Days', 'Last 30 Days'] as DateRangeKey[],
  },
  {
    type: 'Prediction Alert',
    color: 'text-light-error',
    time: '28m ago',
    facility: 'Metro General',
    message: 'Insulin Glargine flagged at 3-day critical threshold at Metro General.',
    windows: ['Dec 07, 2026', 'Last 7 Days', 'Last 30 Days'] as DateRangeKey[],
  },
  {
    type: 'Transfer Proposal',
    color: 'text-light-tertiary',
    time: '1h ago',
    facility: 'St. Jude',
    message: 'AI proposed 25-unit transfer from St. Jude to Metro General.',
    windows: ['Dec 07, 2026', 'Last 7 Days', 'Last 30 Days'] as DateRangeKey[],
  },
  {
    type: 'Procurement',
    color: 'text-light-secondary',
    time: '12d ago',
    facility: 'Mercy Valley',
    message: 'Monthly reorder recommendation generated for Azithromycin 250mg.',
    windows: ['Dec 07, 2026', 'Last 30 Days'] as DateRangeKey[],
  },
];

const FACILITY_SELECT_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Facilities', subtitle: 'Network-wide view' },
  { value: 'metro', label: 'Metro General', subtitle: 'Acute hospital' },
  { value: 'stjude', label: 'St. Jude Regional', subtitle: 'Regional hub' },
  { value: 'mercy', label: 'Mercy Valley', subtitle: 'West clinic' },
  { value: 'northside', label: 'Northside Hub', subtitle: 'Distribution hub' },
  { value: 'riverview', label: 'Riverview Clinic', subtitle: 'Outpatient clinic' },
];

const DATE_SELECT_OPTIONS: readonly SelectOption[] = [
  { value: 'Dec 07, 2026', label: 'Dec 07, 2026', subtitle: 'Live snapshot' },
  { value: 'Last 7 Days', label: 'Last 7 Days', subtitle: 'Dec 01 – Dec 07' },
  { value: 'Last 30 Days', label: 'Last 30 Days', subtitle: 'Nov 07 – Dec 07' },
];

export const DashboardOverview: React.FC = () => {
  const [selectedFacility, setSelectedFacility] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRangeKey>('Dec 07, 2026');
  const [chartRange, setChartRange] = useState<ForecastRange>('30d');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const handleDateChange = (val: string) => {
    const nextDate = val as DateRangeKey;
    setDateRange(nextDate);
    setChartRange(nextDate === 'Last 7 Days' ? '7d' : '30d');
  };

  const [liveSummary, setLiveSummary] = useState<BackendDashboardSummary | null>(null);
  const [liveActivity, setLiveActivity] = useState<BackendActivityEvent[] | null>(null);
  const [liveRisks, setLiveRisks] = useState<BackendRiskItem[] | null>(null);

  const selectedFacOption = FACILITY_SELECT_OPTIONS.find((o) => o.value === selectedFacility);
  const baseFacilityData = FACILITY_DATA[selectedFacility] ?? FACILITY_DATA.all;
  const exactFacilityName = selectedFacility === 'all' ? undefined : selectedFacOption?.label ?? baseFacilityData.label;

  useEffect(() => {
    let active = true;
    apiClient
      .getDashboardSummary(exactFacilityName)
      .then((res) => {
        if (active) setLiveSummary(res);
      })
      .catch(() => {
        if (active) setLiveSummary(null);
      });
    apiClient
      .getActivity(8)
      .then((rows) => {
        if (active) setLiveActivity(rows);
      })
      .catch(() => {
        if (active) setLiveActivity(null);
      });
    apiClient
      .getRisks(14, exactFacilityName)
      .then((rows) => {
        if (active) setLiveRisks(rows);
      })
      .catch(() => {
        if (active) setLiveRisks(null);
      });
    return () => {
      active = false;
    };
  }, [selectedFacility, exactFacilityName]);

  const facilityData: FacilityDashboardData = liveSummary
    ? {
        ...baseFacilityData,
        label: exactFacilityName ?? 'All',
        facilities: String(liveSummary.total_facilities),
        facilityDelta: `${liveSummary.total_batches} batches`,
        medicines: String(liveSummary.medicines_tracked),
        healthPct: `${liveSummary.health_breakdown.healthy}% healthy`,
        donut: {
          healthy: liveSummary.health_breakdown.healthy,
          low: liveSummary.health_breakdown.low_stock,
          nearExpiry: liveSummary.health_breakdown.near_expiry,
          critical: liveSummary.health_breakdown.critical,
        },
        aiOpportunity: {
          ...baseFacilityData.aiOpportunity,
          saved: `+$${(liveSummary.ai_savings_usd / 1000).toFixed(1)}k saved`,
        },
        risks: {
          ...baseFacilityData.risks,
          [dateRange]: {
            ...baseFacilityData.risks[dateRange],
            count: String(liveSummary.stockout_risks).padStart(2, '0'),
            critical: `${liveSummary.critical_risks} critical`,
          },
        },
        expiry: {
          ...baseFacilityData.expiry,
          [dateRange]: {
            ...baseFacilityData.expiry[dateRange],
            count: String(liveSummary.near_expiry_batches).padStart(2, '0'),
            units: `${liveSummary.near_expiry_units.toLocaleString()} units`,
          },
        },
      }
    : baseFacilityData;
  const riskInfo = facilityData.risks[dateRange];
  const expiryInfo = facilityData.expiry[dateRange];
  const q = searchQuery.trim().toLowerCase();

  const alertSource = liveRisks
    ? liveRisks
        .filter((r) => r.risk_level !== 'Healthy')
        .map((r) => ({
          medicine: r.medicine,
          facility: r.facility,
          risk: r.risk_level,
          riskColor:
            r.risk_level === 'Critical'
              ? 'text-light-error'
              : r.risk_level === 'High'
                ? 'text-warning'
                : 'text-light-primary',
          daysLeft: `${Math.floor(r.days_left)} days`,
          status: (r.risk_level === 'Critical' ? 'Action Due' : 'Matched') as 'Action Due' | 'Matched',
          windows: ['Dec 07, 2026', 'Last 7 Days', 'Last 30 Days'] as DateRangeKey[],
        }))
    : DASHBOARD_ALERTS;

  const filteredAlerts = alertSource.filter((a) => {
    const matchWin = a.windows.includes(dateRange);
    const matchFac =
      selectedFacility === 'all' || a.facility.toLowerCase().includes(facilityData.label.toLowerCase());
    const matchQ =
      !q ||
      a.medicine.toLowerCase().includes(q) ||
      a.facility.toLowerCase().includes(q) ||
      a.risk.toLowerCase().includes(q);
    return matchWin && matchFac && matchQ;
  });

  const activitySource = liveActivity
    ? liveActivity.map((ev) => ({
        type: ev.action_type.replace('_', ' '),
        color: ev.action_type.includes('void') || ev.action_type.includes('alert')
          ? 'text-light-error'
          : 'text-light-primary',
        time: new Date(ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        facility: ev.facility_name ?? 'Network',
        message: ev.summary,
        windows: ['Dec 07, 2026', 'Last 7 Days', 'Last 30 Days'] as DateRangeKey[],
      }))
    : NETWORK_ACTIVITY;

  const filteredActivity = activitySource.filter((act) => {
    const matchWin = act.windows.includes(dateRange);
    const matchFac =
      selectedFacility === 'all' ||
      act.facility.toLowerCase().includes(facilityData.label.toLowerCase()) ||
      act.facility === 'Network';
    const matchQ =
      !q ||
      act.type.toLowerCase().includes(q) ||
      act.message.toLowerCase().includes(q);
    return matchWin && matchFac && matchQ;
  });

  return (
    <AppShell
      headerContent={(openMobileSidebar, openNotifications, openHelp) => (
        <>
          <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
            <button
              type="button"
              onClick={openMobileSidebar}
              aria-label="Open navigation"
              className="lg:hidden w-10 h-10 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 inline-flex items-center justify-center text-light-on-surface ms-btn-icon"
            >
              <MaterialIcon name="menu" className="text-[20px]" />
            </button>
            <GlobalSearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search medicines, facilities, batches..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PillSelect
              id="facility-selector"
              ariaLabel="Select healthcare facility"
              value={selectedFacility}
              options={FACILITY_SELECT_OPTIONS}
              onChange={setSelectedFacility}
              align="right"
            />

            <PillSelect
              ariaLabel="Select date range"
              value={dateRange}
              options={DATE_SELECT_OPTIONS}
              onChange={handleDateChange}
              align="right"
            />

            <button
              type="button"
              onClick={openNotifications}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest/90 text-light-on-surface border border-light-outline-variant/50 hover:bg-light-surface-container ms-btn-icon"
            >
              <MaterialIcon name="notifications" className="text-[20px]" />
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-light-error" />
            </button>

            <button
              type="button"
              onClick={openHelp}
              aria-label="Help and support"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest/90 text-light-on-surface border border-light-outline-variant/50 hover:bg-light-surface-container ms-btn-icon"
            >
              <MaterialIcon name="help" className="text-[20px]" />
            </button>

            <Link
              to="/settings"
              className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 hover:bg-light-surface-container ms-btn"
            >
              <img
                src="/assets/avatar_elena.jpg"
                alt="Dr. Elena Vance"
                className="w-7 h-7 rounded-full object-cover"
              />
              <span className="font-label text-label-md text-light-on-surface">Elena V.</span>
            </Link>
          </div>
        </>
      )}
    >
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
            Healthcare Supply Intelligence
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1">
            {selectedFacility === 'all'
              ? `Network-wide medicine availability across 24 facilities · ${dateRange}.`
              : `Filtered view for ${facilityData.label} · ${dateRange}.`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/smart-redistribution"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-lowest/90 text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container ms-btn"
          >
            <MaterialIcon name="swap_horiz" className="text-[18px] text-light-primary" />
            <span className="font-label text-label-lg">Review Transfers</span>
          </Link>
          <Link
            to="/reports"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-light-inverse-surface text-light-inverse-on-surface shadow-sm hover:opacity-90 ms-btn"
          >
            <MaterialIcon name="download" className="text-[18px]" />
            <span className="font-label text-label-lg">Export Brief</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <section aria-label="Network Key Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-3 h-full ms-card ms-fade-up ms-stagger-1">
          <header className="flex items-center justify-between gap-2">
            <span className="font-label text-label-lg text-light-on-surface-variant">Total Facilities</span>
            <span className="w-8 h-8 rounded-full bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center shrink-0">
              <MaterialIcon name="local_hospital" className="text-[18px]" />
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">{facilityData.facilities}</p>
            <span className="font-label text-label-md text-success flex items-center gap-0.5 tabular-nums">
              <MaterialIcon name="arrow_upward" className="text-[16px]" />
              {facilityData.facilityDelta}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {selectedFacility === 'all' ? 'Hospitals & hubs synced' : `${facilityData.label} active`}
            </p>
            <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden">
              <div className="h-full w-11/12 rounded-full bg-light-primary" />
            </div>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-3 h-full ms-card ms-fade-up ms-stagger-2">
          <header className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-light-on-surface-variant">Medicines Tracked</span>
            <span className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center shrink-0">
              <MaterialIcon name="medication" className="text-[18px]" />
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">{facilityData.medicines}</p>
            <span className="font-label text-label-md text-success tabular-nums">{facilityData.healthPct}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="font-body text-body-sm text-light-on-surface-variant">Essential &amp; cold-chain SKUs</p>
            <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden">
              <div className="h-full w-10/12 rounded-full bg-light-secondary" />
            </div>
          </div>
        </article>

        <article className="bg-gradient-to-br from-light-surface-container-lowest/95 via-light-surface-bright/90 to-accent-soft/45 backdrop-blur-md rounded-lg p-5 border border-light-surface-bright/80 shadow-sm flex flex-col justify-between gap-3 h-full ms-card ms-fade-up ms-stagger-3">
          <header className="flex items-center justify-between gap-2">
            <span className="font-label text-label-lg text-light-on-surface-variant">Stockout Risks</span>
            <span className="w-8 h-8 rounded-full bg-light-error-container text-light-on-error-container inline-flex items-center justify-center shrink-0">
              <MaterialIcon name="warning" className="text-[18px]" />
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">{riskInfo.count}</p>
            <span className="font-label text-label-md text-light-error tabular-nums">{riskInfo.critical}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="font-body text-body-sm text-light-on-surface-variant">{riskInfo.subtitle}</p>
            <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden">
              <div className="h-full w-1/3 rounded-full bg-light-error" />
            </div>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-3 h-full ms-card ms-fade-up ms-stagger-4">
          <header className="flex items-center justify-between gap-2">
            <span className="font-label text-label-lg text-light-on-surface-variant">Near-Expiry</span>
            <span className="w-8 h-8 rounded-full bg-warning-container text-on-warning-container inline-flex items-center justify-center shrink-0">
              <MaterialIcon name="event_busy" className="text-[18px]" />
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">{expiryInfo.count}</p>
            <span className="font-label text-label-md text-warning tabular-nums">{expiryInfo.units}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="font-body text-body-sm text-light-on-surface-variant">{expiryInfo.subtitle}</p>
            <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden">
              <div className="h-full w-5/12 rounded-full bg-warning" />
            </div>
          </div>
        </article>
      </section>

      {/* Main Two-Column Dashboard Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Interactive Inventory Health Donut Card */}
          <InventoryHealthDonut
            totalMedicines={facilityData.medicines}
            healthy={facilityData.donut.healthy}
            low={facilityData.donut.low}
            nearExpiry={facilityData.donut.nearExpiry}
            critical={facilityData.donut.critical}
            detailsTo={
              selectedFacility === 'all'
                ? '/inventory'
                : `/inventory?facility=${encodeURIComponent(facilityData.label)}`
            }
          />

          {/* AI Supply Opportunity Card */}
          <article className="bg-gradient-to-br from-light-secondary-container via-light-surface-bright to-accent-soft rounded-lg p-6 border border-light-outline-variant/40 shadow-sm flex flex-col justify-between gap-5 flex-1 ms-card">
            <header className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-light-inverse-surface text-light-inverse-on-surface inline-flex items-center justify-center shrink-0">
                  <MaterialIcon name="auto_awesome" className="text-[14px]" />
                </span>
                <span className="font-label text-label-md text-light-on-surface">AI Opportunity</span>
              </span>
              <span className="font-label text-label-sm px-2.5 py-1 rounded-full bg-light-surface-container-lowest/80 text-light-on-surface tabular-nums">
                {facilityData.aiOpportunity.saved}
              </span>
            </header>

            <div className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-md text-light-on-surface text-balance">
                {facilityData.aiOpportunity.headline}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {facilityData.aiOpportunity.body}
              </p>
            </div>

            <footer>
              <Link
                to="/smart-redistribution"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-surface-container-lowest/95 text-light-on-surface border border-light-outline-variant/50 shadow-sm hover:bg-light-surface-container-lowest ms-btn"
              >
                <span className="font-label text-label-lg font-semibold">Explore Opportunities</span>
                <MaterialIcon name="arrow_forward" className="text-[18px]" />
              </Link>
            </footer>
          </article>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Interactive Medicine Demand Forecast Chart Card */}
          <MedicineDemandForecastChart
            facilityKey={selectedFacility}
            onFacilityChange={setSelectedFacility}
            range={chartRange}
            onRangeChange={setChartRange}
          />

          {/* Recent Supply Alerts Table Card */}
          <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 flex-1 ms-card">
            <header className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface">Recent Supply Alerts</h2>
              <Link to="/stockout-predictions" className="font-label text-label-md text-light-primary hover:underline">
                View All
              </Link>
            </header>

            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant/60">
                    <th scope="col" className="py-2.5 pr-2 font-label text-label-md text-light-on-surface-variant">Medicine</th>
                    <th scope="col" className="py-2.5 px-1.5 font-label text-label-md text-light-on-surface-variant">Facility</th>
                    <th scope="col" className="py-2.5 px-1.5 font-label text-label-md text-light-on-surface-variant">Risk</th>
                    <th scope="col" className="py-2.5 px-1.5 whitespace-nowrap font-label text-label-md text-light-on-surface-variant">Days Left</th>
                    <th scope="col" className="py-2.5 pl-1.5 text-right whitespace-nowrap font-label text-label-md text-light-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40">
                  {filteredAlerts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-body-sm text-light-on-surface-variant">
                        No supply alerts for {facilityData.label} ({dateRange}).
                      </td>
                    </tr>
                  ) : (
                    filteredAlerts.map((alert) => (
                      <tr key={alert.medicine} className="hover:bg-light-surface-container-low/40 transition-colors duration-state-change">
                        <td className="py-3 pr-2 font-body text-body-sm font-medium text-light-on-surface">{alert.medicine}</td>
                        <td className="py-3 px-1.5 font-body text-body-sm text-light-on-surface-variant">{alert.facility}</td>
                        <td className={`py-3 px-1.5 font-label text-label-md ${alert.riskColor} whitespace-nowrap`}>{alert.risk}</td>
                        <td className="py-3 px-1.5 whitespace-nowrap font-body text-body-sm tabular-nums text-light-on-surface">{alert.daysLeft}</td>
                        <td className="py-3 pl-1.5 text-right whitespace-nowrap">
                          {alert.status === 'Critical' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-light-error shrink-0" />
                              <span className="font-label text-label-md">Critical</span>
                            </span>
                          ) : alert.status === 'Action Due' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" />
                              <span className="font-label text-label-md">Action Due</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
                              <span className="font-label text-label-md">Matched</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </section>

      {/* Recent Network Activity */}
      <section aria-label="Recent Activity" className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm ms-card">
        <header className="flex items-center justify-between mb-4">
          <h2 className="font-title text-title-lg text-light-on-surface">Recent Network Activity</h2>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {selectedFacility === 'all' ? `Live sync across 24 facilities · ${dateRange}` : `${facilityData.label} · ${dateRange}`}
          </span>
        </header>
        {filteredActivity.length === 0 ? (
          <p className="py-4 text-center text-body-sm text-light-on-surface-variant">
            No activity logged for {facilityData.label} in {dateRange}.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {filteredActivity.map((act) => (
              <div key={act.type} className="p-4 rounded-md bg-light-surface-container-low/70 border border-light-outline-variant/40 flex flex-col gap-1.5 ms-card">
                <div className="flex items-center justify-between">
                  <span className={`font-label text-label-md ${act.color}`}>{act.type}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{act.time}</span>
                </div>
                <p className="font-body text-body-md text-light-on-surface">{act.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
};
