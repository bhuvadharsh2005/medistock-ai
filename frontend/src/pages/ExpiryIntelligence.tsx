import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { apiClient } from '../services/api';

const EXPIRY_BATCHES = [
  {
    medicine: 'Ceftriaxone 1g Vial',
    facility: 'Mercy Valley',
    batchId: 'B-2026-882',
    available: 190,
    expiryDate: 'Dec 13, 2026',
    daysLeft: '6d',
    daysColor: 'font-semibold text-light-error',
    expectedUse: 72,
    surplus: 118,
    surplusColor: 'font-semibold text-warning',
    actionType: 'transfer' as const,
  },
  {
    medicine: 'Vancomycin 500mg',
    facility: 'St. Jude Regional',
    batchId: 'B-2026-714',
    available: 240,
    expiryDate: 'Dec 25, 2026',
    daysLeft: '18d',
    daysColor: 'font-semibold text-warning',
    expectedUse: 210,
    surplus: 30,
    surplusColor: '',
    actionType: 'fefo' as const,
  },
  {
    medicine: 'Heparin Sodium 5000U',
    facility: 'Northside Hub',
    batchId: 'B-2026-331',
    available: 410,
    expiryDate: 'Jan 04, 2027',
    daysLeft: '28d',
    daysColor: '',
    expectedUse: 260,
    surplus: 150,
    surplusColor: '',
    actionType: 'pause' as const,
  },
];

export const ExpiryIntelligence: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [batches, setBatches] = useState([...EXPIRY_BATCHES]);

  useEffect(() => {
    let active = true;
    apiClient
      .getExpiry(90)
      .then((rows) => {
        if (!active || rows.length === 0) return;
        const mapped = rows.map((r) => ({
          medicine: r.medicine,
          facility: r.facility,
          batchId: r.batch_code,
          available: r.qty_on_hand,
          expiryDate: r.expiry,
          daysLeft: `${r.days_to_expiry}d`,
          daysColor:
            r.days_to_expiry <= 7
              ? 'font-semibold text-light-error'
              : r.days_to_expiry <= 30
                ? 'font-semibold text-warning'
                : '',
          expectedUse: r.expected_use_before_expiry,
          surplus: r.surplus_units,
          surplusColor: r.surplus_units > 0 && r.days_to_expiry <= 14 ? 'font-semibold text-warning' : '',
          actionType: (r.surplus_units > 50 ? 'transfer' : r.days_to_expiry <= 21 ? 'fefo' : 'pause') as
            | 'transfer'
            | 'fefo'
            | 'pause',
        }));
        setBatches(mapped);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const q = searchQuery.trim().toLowerCase();

  const filteredBatches = batches.filter(
    (b) =>
      !q ||
      b.medicine.toLowerCase().includes(q) ||
      b.facility.toLowerCase().includes(q) ||
      b.batchId.toLowerCase().includes(q)
  );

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
                placeholder="Search expiring batches..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-md focus:bg-light-surface-container-lowest focus:border-light-primary"
              />
            </div>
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
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Medicine Expiry Intelligence
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
          Reduce medicine wastage with proactive expiry monitoring and FEFO prioritization.
        </p>
      </div>

      {/* 4 Expiry Window Cards */}
      {(() => {
        const exp7 = batches.filter((b) => parseInt(b.daysLeft, 10) <= 7).length;
        const exp30 = batches.filter((b) => parseInt(b.daysLeft, 10) <= 30).length;
        const exp90 = batches.filter((b) => parseInt(b.daysLeft, 10) <= 90).length;
        const totalSurplus = batches.reduce((sum, b) => sum + b.surplus, 0);
        return (
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-1">
              <p className="text-title-md text-light-on-surface-variant">Expiring in 7 Days</p>
              <p className="text-display-lg text-light-error tabular-nums mt-1">{String(exp7).padStart(2, '0')}</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Immediate FEFO or transfer needed</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-2">
              <p className="text-title-md text-light-on-surface-variant">Expiring in 30 Days</p>
              <p className="text-display-lg text-warning tabular-nums mt-1">{String(exp30).padStart(2, '0')}</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Eligible for regional redistribution</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-3">
              <p className="text-title-md text-light-on-surface-variant">Expiring in 90 Days</p>
              <p className="text-display-lg text-light-secondary tabular-nums mt-1">{String(exp90).padStart(2, '0')}</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Monitor consumption velocity</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-4">
              <p className="text-title-md text-light-on-surface-variant">Potential Waste Units</p>
              <p className="text-display-lg text-light-on-surface tabular-nums mt-1">{totalSurplus.toLocaleString()}</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">
                Est. ${(totalSurplus * 19).toLocaleString()} recoverable value
              </p>
            </article>
          </section>
        );
      })()}

      {/* Visual Expiry Timeline */}
      <section className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 ms-card">
        <header className="flex items-center justify-between">
          <h2 className="font-title text-title-lg text-light-on-surface">Batch Expiry Horizon</h2>
          <span className="text-body-sm text-light-on-surface-variant">FEFO (First Expiry, First Out) Priority</span>
        </header>
        <div className="w-full h-4 rounded-full bg-light-surface-container overflow-hidden flex">
          <div className="h-full bg-light-error w-[12%]" title="0-7 days" />
          <div className="h-full bg-warning w-[24%]" title="8-30 days" />
          <div className="h-full bg-light-secondary w-[34%]" title="31-90 days" />
          <div className="h-full bg-success w-[30%]" title="90+ days" />
        </div>
        <div className="flex flex-wrap gap-6 text-label-md text-light-on-surface-variant">
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-light-error" />0–7 Days (4 batches)</span>
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-warning" />8–30 Days (12 batches)</span>
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-light-secondary" />31–90 Days (28 batches)</span>
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-success" />90+ Days (Healthy)</span>
        </div>
      </section>

      {/* Batch-Level Expiry Table */}
      <section className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg border border-light-outline-variant/50 shadow-sm overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/50">
                <th className="py-3.5 px-4 text-label-md text-light-on-surface-variant">Medicine</th>
                <th className="py-3.5 px-2.5 text-label-md text-light-on-surface-variant">Facility</th>
                <th className="py-3.5 px-2.5 text-label-md text-light-on-surface-variant">Batch ID</th>
                <th className="py-3.5 px-2.5 text-label-md text-light-on-surface-variant">Available</th>
                <th className="py-3.5 px-2.5 text-label-md text-light-on-surface-variant">Expiry Date</th>
                <th className="py-3.5 px-2.5 text-label-md text-light-on-surface-variant">Days Left</th>
                <th className="py-3.5 px-2.5 text-label-md text-light-on-surface-variant">Expected Use</th>
                <th className="py-3.5 px-2.5 text-label-md text-light-on-surface-variant">Surplus</th>
                <th className="py-3.5 px-4 text-right text-label-md text-light-on-surface-variant whitespace-nowrap">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-body-md text-light-on-surface-variant">
                    No expiring batches match your search.
                  </td>
                </tr>
              ) : (
                filteredBatches.map((batch) => (
                  <tr key={batch.batchId} className="hover:bg-light-surface-container-low/40">
                    <td className="py-3.5 px-4 font-medium">{batch.medicine}</td>
                    <td className="py-3.5 px-2.5 text-light-on-surface-variant">{batch.facility}</td>
                    <td className="py-3.5 px-2.5 font-mono text-mono-sm whitespace-nowrap">{batch.batchId}</td>
                    <td className="py-3.5 px-2.5 tabular-nums">{batch.available}</td>
                    <td className="py-3.5 px-2.5 tabular-nums whitespace-nowrap">{batch.expiryDate}</td>
                    <td className={`py-3.5 px-2.5 tabular-nums ${batch.daysColor}`}>{batch.daysLeft}</td>
                    <td className="py-3.5 px-2.5 tabular-nums">{batch.expectedUse}</td>
                    <td className={`py-3.5 px-2.5 tabular-nums ${batch.surplusColor}`}>{batch.surplus}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {batch.actionType === 'transfer' ? (
                        <Link
                          to="/smart-redistribution"
                          className="inline-flex items-center whitespace-nowrap px-3 py-1 rounded-full bg-light-primary text-light-on-primary text-label-md ms-btn"
                        >
                          Transfer Eligible Stock
                        </Link>
                      ) : batch.actionType === 'fefo' ? (
                        <span className="inline-flex items-center whitespace-nowrap px-3 py-1 rounded-full bg-warning-container text-on-warning-container text-label-md">
                          Prioritize FEFO
                        </span>
                      ) : (
                        <Link
                          to="/procurement"
                          className="inline-flex items-center whitespace-nowrap px-3 py-1 rounded-full border border-light-outline-variant text-label-md ms-btn"
                        >
                          Pause Reorder
                        </Link>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
};
