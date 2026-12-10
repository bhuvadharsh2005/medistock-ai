import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import {
  DepletionMedicineOption,
  StockDepletionChart,
} from '../components/charts/StockDepletionChart';
import { PillSelect, SelectOption } from '../components/ui/PillSelect';
import { STOCKOUT_RISK_QUEUE, StockoutRiskItem } from '../data/mockData';
import { apiClient } from '../services/api';

const HORIZON_OPTIONS: readonly SelectOption[] = [
  { value: 'Next 14 Days', label: 'Next 14 Days' },
  { value: 'Next 30 Days', label: 'Next 30 Days' },
];

const DEPLETION_OPTIONS: readonly DepletionMedicineOption[] = [
  {
    medicine: 'Insulin Glargine 100U/mL',
    facility: 'Metro General Hospital',
    stock: 45,
    daily: 15,
    lead: 6,
    safety: 60,
  },
  {
    medicine: 'Atorvastatin 20mg Tabs',
    facility: 'Metro General Hospital',
    stock: 110,
    daily: 22,
    lead: 5,
    safety: 120,
  },
  {
    medicine: 'Azithromycin 250mg',
    facility: 'Mercy Valley Clinic',
    stock: 140,
    daily: 20,
    lead: 4,
    safety: 100,
  },
];

export const StockoutPredictions: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [horizon, setHorizon] = useState('Next 14 Days');
  const [selectedMedName, setSelectedMedName] = useState(DEPLETION_OPTIONS[0].medicine);
  const [simStock, setSimStock] = useState(45);
  const [simDemand, setSimDemand] = useState(15);
  const [simLead, setSimLead] = useState(6);
  const [explainedItem, setExplainedItem] = useState<StockoutRiskItem | null>(null);
  const [riskQueue, setRiskQueue] = useState<StockoutRiskItem[]>([...STOCKOUT_RISK_QUEUE]);

  useEffect(() => {
    let active = true;
    const days = horizon === 'Next 30 Days' ? 30 : 14;
    apiClient
      .getRisks(days)
      .then((rows) => {
        if (!active || rows.length === 0) return;
        const mapped: StockoutRiskItem[] = rows
          .filter((r) => r.risk_level !== 'Healthy')
          .map((r) => ({
            medicine: r.medicine,
            facility: r.facility,
            currentStock: `${r.current_stock} units`,
            dailyUse: `${r.daily_use}/day`,
            daysLeft: `${Math.floor(r.days_left)} days`,
            leadTime: `${r.lead_time} days`,
            stockoutDate: r.stockout_date,
            riskLevel: r.risk_level === 'Healthy' ? 'Medium' : r.risk_level,
            explanation: r.explanation,
          }));
        if (mapped.length > 0) setRiskQueue(mapped);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [horizon]);

  const selectedMedicine =
    DEPLETION_OPTIONS.find((o) => o.medicine === selectedMedName) ?? DEPLETION_OPTIONS[0];

  const handleSelectMedicine = (medName: string) => {
    const found = DEPLETION_OPTIONS.find((o) => o.medicine === medName);
    setSelectedMedName(medName);
    if (found) {
      setSimStock(found.stock);
      setSimDemand(found.daily);
      setSimLead(found.lead);
    }
  };

  const explainModalRef = useRef<HTMLDialogElement>(null);

  const q = searchQuery.trim().toLowerCase();
  const filteredQueue = riskQueue.filter(
    (row) => !q || row.medicine.toLowerCase().includes(q) || row.facility.toLowerCase().includes(q)
  );

  const simDays = simStock / simDemand;
  const simBadge =
    simDays < simLead
      ? {
          label: 'Critical Risk',
          classes:
            'px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container text-label-md font-semibold whitespace-nowrap shrink-0',
        }
      : simDays < simLead + 3
        ? {
            label: 'Moderate Risk',
            classes:
              'px-3 py-1 rounded-full bg-warning-container text-on-warning-container text-label-md font-semibold whitespace-nowrap shrink-0',
          }
        : {
            label: 'Healthy Buffer',
            classes:
              'px-3 py-1 rounded-full bg-success-container text-on-success-container text-label-md font-semibold whitespace-nowrap shrink-0',
          };

  const showExplain = (item: StockoutRiskItem) => {
    handleSelectMedicine(item.medicine);
    setExplainedItem(item);
    explainModalRef.current?.showModal();
  };

  return (
    <AppShell
      headerContent={(openMobileSidebar) => (
        <>
          <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
            <button
              type="button"
              onClick={openMobileSidebar}
              aria-label="Open navigation"
              className="lg:hidden w-10 h-10 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 inline-flex items-center justify-center"
            >
              <MaterialIcon name="menu" className="text-[20px]" />
            </button>
            <div className="relative flex-1">
              <MaterialIcon
                name="search"
                className="text-[18px] text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search predictions by medicine or facility..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-md focus:bg-light-surface-container-lowest focus:border-light-primary"
              />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <PillSelect
              ariaLabel="Forecast horizon"
              value={horizon}
              options={HORIZON_OPTIONS}
              onChange={setHorizon}
              align="right"
            />
            <Link
              to="/settings"
              className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50"
            >
              <img src="/assets/avatar_elena.jpg" alt="Dr. Elena Vance" className="w-7 h-7 rounded-full object-cover" />
              <span className="font-label text-label-md text-light-on-surface">Elena V.</span>
            </Link>
          </div>
        </>
      )}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Predictive Stockout Intelligence
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
          Identify potential shortages before inventory reaches zero · Horizon: {horizon}.
        </p>
      </div>

      {/* Top 4 Metrics */}
      {(() => {
        const criticalCount = riskQueue.filter((r) => r.riskLevel === 'Critical').length;
        const moderateCount = riskQueue.filter((r) => r.riskLevel !== 'Critical').length;
        const avgDays =
          riskQueue.length > 0
            ? (
                riskQueue.reduce((sum, r) => sum + (parseFloat(r.daysLeft) || 0), 0) / riskQueue.length
              ).toFixed(1)
            : '0.0';
        const affectedFacs = new Set(riskQueue.map((r) => r.facility)).size;
        return (
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-1">
              <p className="text-title-md text-light-on-surface-variant">Critical Risk</p>
              <p className="text-display-lg text-light-error tabular-nums mt-1">
                {String(criticalCount).padStart(2, '0')}
              </p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Stockout before supplier delivery</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-2">
              <p className="text-title-md text-light-on-surface-variant">Moderate Risk</p>
              <p className="text-display-lg text-warning tabular-nums mt-1">
                {String(moderateCount).padStart(2, '0')}
              </p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Approaching safety stock floor</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-3">
              <p className="text-title-md text-light-on-surface-variant">Avg Days to Stockout</p>
              <p className="text-display-lg text-light-on-surface tabular-nums mt-1">{avgDays}d</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Across flagged SKUs</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-4">
              <p className="text-title-md text-light-on-surface-variant">Facilities Affected</p>
              <p className="text-display-lg text-light-primary tabular-nums mt-1">
                {String(affectedFacs).padStart(2, '0')}
              </p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Across connected network</p>
            </article>
          </section>
        );
      })()}

      {/* Depletion Chart + What-if Simulation Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <StockDepletionChart
          selectedMedicine={selectedMedicine}
          options={DEPLETION_OPTIONS}
          onSelectMedicine={handleSelectMedicine}
          simStock={simStock}
          simDemand={simDemand}
          simLead={simLead}
        />

        {/* What-if Simulation Panel */}
        <article className="lg:col-span-5 bg-gradient-to-br from-light-secondary-container/60 via-light-surface-bright to-accent-soft/50 rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-4 ms-card">
          <header>
            <span className="inline-flex items-center gap-1.5 text-label-md text-light-primary mb-1">
              <MaterialIcon name="tune" className="text-[16px]" />
              What-if Simulation
            </span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Test Demand &amp; Lead-Time Scenarios
            </h2>
          </header>

          <div className="flex flex-col gap-4">
            <div>
              <div className="flex justify-between text-label-md mb-1">
                <span>Current Stock (units)</span>
                <span className="font-mono tabular-nums font-semibold">{simStock}</span>
              </div>
              <input
                type="range"
                min={15}
                max={200}
                value={simStock}
                onChange={(e) => setSimStock(Number(e.target.value))}
                className="w-full accent-light-primary"
              />
            </div>
            <div>
              <div className="flex justify-between text-label-md mb-1">
                <span>Daily Demand (units/day)</span>
                <span className="font-mono tabular-nums font-semibold">{simDemand}</span>
              </div>
              <input
                type="range"
                min={5}
                max={40}
                value={simDemand}
                onChange={(e) => setSimDemand(Number(e.target.value))}
                className="w-full accent-light-primary"
              />
            </div>
            <div>
              <div className="flex justify-between text-label-md mb-1">
                <span>Supplier Lead Time (days)</span>
                <span className="font-mono tabular-nums font-semibold">{simLead}</span>
              </div>
              <input
                type="range"
                min={1}
                max={14}
                value={simLead}
                onChange={(e) => setSimLead(Number(e.target.value))}
                className="w-full accent-light-primary"
              />
            </div>
          </div>

          <div className="p-4 rounded-md bg-light-surface-container-lowest/90 border border-light-outline-variant/40 flex items-center justify-between">
            <div>
              <p className="text-body-sm text-light-on-surface-variant">Simulated Days Remaining</p>
              <p className="text-headline-md text-light-on-surface tabular-nums">{simDays.toFixed(1)} days</p>
            </div>
            <span className={simBadge.classes}>{simBadge.label}</span>
          </div>
        </article>
      </section>

      {/* Risk Table */}
      <section className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg border border-light-outline-variant/50 shadow-sm overflow-hidden">
        <header className="p-5 border-b border-light-outline-variant/40 flex items-center justify-between">
          <h2 className="font-title text-title-lg text-light-on-surface">Predicted Stockout Risk Queue</h2>
          <span className="text-body-sm text-light-on-surface-variant">Click any row for AI risk explanation</span>
        </header>
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/50">
                <th className="py-3 px-4 text-label-md text-light-on-surface-variant">Medicine</th>
                <th className="py-3 px-2.5 text-label-md text-light-on-surface-variant">Facility</th>
                <th className="py-3 px-2.5 text-label-md text-light-on-surface-variant whitespace-nowrap">Current Stock</th>
                <th className="py-3 px-2.5 text-label-md text-light-on-surface-variant whitespace-nowrap">Daily Use</th>
                <th className="py-3 px-2.5 text-label-md text-light-on-surface-variant whitespace-nowrap">Days Left</th>
                <th className="py-3 px-2.5 text-label-md text-light-on-surface-variant whitespace-nowrap">Lead Time</th>
                <th className="py-3 px-2.5 text-label-md text-light-on-surface-variant whitespace-nowrap">Stockout Date</th>
                <th className="py-3 px-4 text-right text-label-md text-light-on-surface-variant whitespace-nowrap">Risk Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {filteredQueue.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-body-md text-light-on-surface-variant">
                    No predicted stockout risks match your search.
                  </td>
                </tr>
              ) : (
                filteredQueue.map((row) => (
                  <tr
                    key={row.medicine}
                    onClick={() => showExplain(row)}
                    className="hover:bg-light-surface-container-low/50 cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-medium">{row.medicine}</td>
                    <td className="py-3.5 px-2.5 text-light-on-surface-variant">{row.facility}</td>
                    <td className="py-3.5 px-2.5 tabular-nums whitespace-nowrap">{row.currentStock}</td>
                    <td className="py-3.5 px-2.5 tabular-nums whitespace-nowrap">{row.dailyUse}</td>
                    <td
                      className={`py-3.5 px-2.5 tabular-nums whitespace-nowrap ${
                        row.riskLevel === 'Critical'
                          ? 'font-semibold text-light-error'
                          : row.riskLevel === 'High'
                            ? 'font-semibold text-warning'
                            : ''
                      }`}
                    >
                      {row.daysLeft}
                    </td>
                    <td className="py-3.5 px-2.5 tabular-nums whitespace-nowrap">{row.leadTime}</td>
                    <td className="py-3.5 px-2.5 tabular-nums whitespace-nowrap">{row.stockoutDate}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {row.riskLevel === 'Critical' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container text-label-md whitespace-nowrap">
                          Critical
                        </span>
                      ) : row.riskLevel === 'High' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container text-label-md whitespace-nowrap">
                          High
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md whitespace-nowrap">
                          Medium
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Prediction Explanation Modal */}
      <dialog
        ref={explainModalRef}
        id="explain-modal"
        className="rounded-xl bg-light-surface-container-lowest/95 backdrop-blur-xl p-6 max-w-lg w-full border border-light-outline-variant/60 shadow-2xl backdrop:bg-light-scrim/40"
      >
        <header className="flex items-center justify-between mb-3">
          <h2 className="font-title text-title-lg text-light-on-surface">
            {explainedItem?.medicine ?? 'Risk Explanation'}
          </h2>
          <button
            type="button"
            onClick={() => explainModalRef.current?.close()}
            className="w-8 h-8 rounded-full hover:bg-light-surface-container inline-flex items-center justify-center"
          >
            <MaterialIcon name="close" className="text-[20px]" />
          </button>
        </header>
        <p className="font-body text-body-md text-light-on-surface-variant mb-5">
          {explainedItem?.explanation}
        </p>
        <footer className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => explainModalRef.current?.close()}
            className="px-4 py-2 rounded-full border border-light-outline-variant text-label-lg"
          >
            Close
          </button>
          <Link
            to="/smart-redistribution"
            className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary text-label-lg ms-btn"
          >
            Find Donor Stock
          </Link>
        </footer>
      </dialog>
    </AppShell>
  );
};
