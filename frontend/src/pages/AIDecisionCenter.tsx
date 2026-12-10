import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { apiClient, type BackendDecisionsResponse } from '../services/api';

export const AIDecisionCenter: React.FC = () => {
  const [surge, setSurge] = useState(15);
  const [xfer, setXfer] = useState(25);
  const [decisions, setDecisions] = useState<BackendDecisionsResponse | null>(null);

  useEffect(() => {
    apiClient.getDecisions().then(setDecisions).catch(() => {});
  }, []);

  const baseStock = decisions?.top_risks?.[0]?.current_stock ?? 45;
  const baseDaily = decisions?.top_risks?.[0]?.daily_use ?? 15;
  const daily = baseDaily * (1 + surge / 100);
  const simulatedCoverage = ((baseStock + xfer) / daily).toFixed(1);

  return (
    <AppShell
      headerContent={(openMobileSidebar) => (
        <>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openMobileSidebar}
              aria-label="Open navigation"
              className="lg:hidden w-10 h-10 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 inline-flex items-center justify-center"
            >
              <MaterialIcon name="menu" className="text-[20px]" />
            </button>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-light-primary-container text-light-on-primary-container text-label-md font-medium">
              <MaterialIcon name="auto_awesome" className="text-[16px]" />
              Explainable AI Engine · Live Inventory Sync
            </span>
          </div>
          <Link
            to="/settings"
            className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50"
          >
            <img src="/assets/avatar_elena.jpg" alt="Dr. Elena Vance" className="w-7 h-7 rounded-full object-cover" />
            <span className="font-label text-label-md text-light-on-surface">Elena V.</span>
          </Link>
        </>
      )}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">AI Supply Decision Center</h1>
        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
          Understand the reasoning behind every recommendation, grounded in live facility data.
        </p>
      </div>

      {/* Impact Analysis 4 Cards */}
      {(() => {
        const ranked = decisions?.ranked_decisions ?? [];
        const totalUnits = ranked.reduce((s, d) => s + d.recommended_qty, 0) || 105;
        const pendingCount = ranked.filter((d) => d.status === 'pending').length;
        const estValue = totalUnits * 42;
        const safetyFloor = decisions?.safety_floor_days ?? 7;
        return (
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-1">
              <p className="text-title-md text-light-on-surface-variant">Active Proposals</p>
              <p className="text-display-lg text-success tabular-nums mt-1">{String(pendingCount).padStart(2, '0')}</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Pending human approval</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-2">
              <p className="text-title-md text-light-on-surface-variant">Est. Value Protected</p>
              <p className="text-display-lg text-light-primary tabular-nums mt-1">${estValue.toLocaleString()}</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">From proposed transfers</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-3">
              <p className="text-title-md text-light-on-surface-variant">Units Recommended</p>
              <p className="text-display-lg text-light-on-surface tabular-nums mt-1">{totalUnits}</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Across {ranked.length || 2} corridors</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-4">
              <p className="text-title-md text-light-on-surface-variant">Safety Stock Floor</p>
              <p className="text-display-lg text-light-secondary tabular-nums mt-1">{safetyFloor}d</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Configured donor buffer</p>
            </article>
          </section>
        );
      })()}

      {/* Explainable Recommendations + What-if Simulator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Priority #1 */}
          <article className="bg-gradient-to-br from-light-secondary-container/70 via-light-surface-bright to-accent-soft/60 rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 ms-card">
            <header className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container text-label-md font-semibold whitespace-nowrap">
                Priority #1 · {decisions?.ranked_decisions?.[0]?.risk_tag ?? 'Critical Shortage'}
              </span>
              <span className="text-label-md text-light-on-surface-variant whitespace-nowrap capitalize">
                Status: {decisions?.ranked_decisions?.[0]?.status ?? 'pending'}
              </span>
            </header>
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface mb-1">
                {decisions?.ranked_decisions?.[0]?.title ?? 'Explainable Reasoning'}
              </h2>
              <p className="text-body-md text-light-on-surface">
                {decisions?.top_risks?.[0]?.explanation ??
                  'Metro General is predicted to run out of Insulin Glargine 100U/mL in 3 days because 45 units cannot cover 15 units/day demand during the 6-day lead time.'}
              </p>
            </div>
            <div className="p-4 rounded-md bg-light-surface-container-lowest/85 border border-light-outline-variant/40">
              <h3 className="font-title text-title-md text-light-primary mb-1">Suggested Action</h3>
              <p className="text-body-md text-light-on-surface-variant">
                {decisions?.ranked_decisions?.[0]?.explanation ??
                  'St. Jude Regional has transferable surplus units. A proposed transfer of 25 units extends coverage past the supplier delivery window.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/smart-redistribution"
                className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary text-label-lg ms-btn"
              >
                Review Transfer Proposal
              </Link>
              <Link
                to="/stockout-predictions"
                className="px-4 py-2.5 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant text-label-lg ms-btn"
              >
                Inspect Forecast
              </Link>
            </div>
          </article>

          {/* Priority #2 */}
          <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-3 ms-card">
            <header className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-warning-container text-on-warning-container text-label-md font-semibold whitespace-nowrap">
                Priority #2 · {decisions?.ranked_decisions?.[1]?.risk_tag ?? 'Expiry Prevention'}
              </span>
              <span className="text-label-md text-light-on-surface-variant whitespace-nowrap capitalize">
                Status: {decisions?.ranked_decisions?.[1]?.status ?? 'pending'}
              </span>
            </header>
            <p className="text-body-md text-light-on-surface font-medium">
              {decisions?.ranked_decisions?.[1]?.title ?? 'Ceftriaxone 1g Vial (Mercy Valley -> Northside Hub)'}
            </p>
            <p className="text-body-sm text-light-on-surface-variant">
              <strong>Suggested Action:</strong>{' '}
              {decisions?.ranked_decisions?.[1]?.explanation ??
                'Transfer 80 units to Northside Hub to prevent expiry wastage before Dec 13.'}
            </p>
          </article>
        </div>

        {/* Scenario Comparison Simulator */}
        <article className="lg:col-span-5 bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-4 ms-card">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">Scenario Comparison Simulator</h2>
            <p className="text-body-sm text-light-on-surface-variant mt-1">
              Adjust network demand spike or transfer volume to compare outcomes.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex justify-between text-label-md mb-1">
                <span>Demand Surge (%)</span>
                <span className="font-mono tabular-nums">+{surge}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                value={surge}
                onChange={(e) => setSurge(Number(e.target.value))}
                className="w-full accent-light-primary"
              />
            </div>
            <div>
              <div className="flex justify-between text-label-md mb-1">
                <span>Transfer Allocation (units)</span>
                <span className="font-mono tabular-nums">{xfer}</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={xfer}
                onChange={(e) => setXfer(Number(e.target.value))}
                className="w-full accent-light-primary"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 p-4 rounded-md bg-light-surface-container-low/70 border border-light-outline-variant/40">
            <div>
              <p className="text-label-sm text-light-on-surface-variant">Baseline Coverage</p>
              <p className="text-title-lg text-light-error tabular-nums">3.0 days</p>
            </div>
            <div>
              <p className="text-label-sm text-light-on-surface-variant">Simulated Coverage</p>
              <p className="text-title-lg text-success tabular-nums">{simulatedCoverage} days</p>
            </div>
          </div>
        </article>
      </section>
    </AppShell>
  );
};
