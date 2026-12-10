import React, { useEffect, useRef, useState } from 'react';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { Toast } from '../components/ui/Toast';
import { useToast } from '../hooks/useToast';
import { apiClient } from '../services/api';

type ProposalState = 'Pending' | 'Approved' | 'Rejected';

interface ProposalItem {
  readonly id: number;
  readonly medicine: string;
  readonly route: string;
  readonly riskLabel: string;
  readonly riskStyle: 'error' | 'warning';
  readonly donor: string;
  readonly receiver: string;
  readonly transferable: string;
  readonly recommended: string;
  readonly benefit: string;
}

const PROPOSALS: readonly ProposalItem[] = [
  {
    id: 1,
    medicine: 'Insulin Glargine 100U/mL',
    route: 'Route: St. Jude Regional → Metro General (18 min transit)',
    riskLabel: 'Critical Risk',
    riskStyle: 'error',
    donor: 'St. Jude Regional',
    receiver: 'Metro General',
    transferable: '60 units',
    recommended: '25 units',
    benefit:
      "Extends Metro General coverage by 48 hours and prevents critical stockout while preserving St. Jude's 14-day safety buffer.",
  },
  {
    id: 2,
    medicine: 'Ceftriaxone 1g Vial',
    route: 'Route: Mercy Valley → Northside Hub (24 min transit)',
    riskLabel: 'Near Expiry',
    riskStyle: 'warning',
    donor: 'Mercy Valley Clinic',
    receiver: 'Northside Hub',
    transferable: '118 units',
    recommended: '80 units',
    benefit:
      'Prevents expiry wastage of 80 vials (Batch B-2026-882) by routing to high-consumption hub before Dec 13.',
  },
];

export const SmartRedistribution: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [proposals, setProposals] = useState<ProposalItem[]>([...PROPOSALS]);
  const [states, setStates] = useState<Record<number, ProposalState>>({ 1: 'Pending', 2: 'Pending' });
  const detailModalRef = useRef<HTMLDialogElement>(null);
  const { toastMsg, showToast } = useToast();

  useEffect(() => {
    let active = true;
    apiClient
      .getTransferProposals()
      .then((rows) => {
        if (!active || rows.length === 0) return;
        const mapped: ProposalItem[] = rows.map((r) => ({
          id: r.id,
          medicine: r.medicine,
          route: `Route: ${r.donor_facility} → ${r.receiver_facility} (${r.transit_minutes} min transit)`,
          riskLabel: r.risk_tag,
          riskStyle: r.risk_tag === 'Critical Risk' ? 'error' : 'warning',
          donor: r.donor_facility,
          receiver: r.receiver_facility,
          transferable: `${r.transferable_stock} units`,
          recommended: `${r.recommended_qty} units`,
          benefit: r.expected_benefit,
        }));
        const nextStates: Record<number, ProposalState> = {};
        rows.forEach((r) => {
          nextStates[r.id] = r.status === 'approved' ? 'Approved' : r.status === 'rejected' ? 'Rejected' : 'Pending';
        });
        setProposals(mapped);
        setStates(nextStates);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const filteredProposals = proposals.filter(
    (p) =>
      !q ||
      p.medicine.toLowerCase().includes(q) ||
      p.donor.toLowerCase().includes(q) ||
      p.receiver.toLowerCase().includes(q)
  );

  const handleDecision = async (id: number, medicine: string, decision: ProposalState) => {
    const prevState = states[id] ?? 'Pending';
    setStates((prev) => ({ ...prev, [id]: decision }));
    try {
      await apiClient.decideTransferProposal(id, decision === 'Approved' ? 'approved' : 'rejected');
      showToast(
        decision === 'Approved'
          ? `Approved transfer for ${medicine}`
          : `Rejected proposal for ${medicine}`
      );
    } catch (err) {
      setStates((prev) => ({ ...prev, [id]: prevState }));
      showToast(err instanceof Error ? err.message : `Failed to update proposal for ${medicine}`);
    }
  };

  const renderStatusBadge = (state: ProposalState) => {
    if (state === 'Approved') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container text-label-md font-medium mb-2">
          Approved · Dispatch Scheduled
        </span>
      );
    }
    if (state === 'Rejected') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container text-label-md font-medium mb-2">
          Rejected by Operator
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container text-label-md font-medium mb-2">
        Pending Authorization
      </span>
    );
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
                placeholder="Search donor or receiver proposals..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-md focus:bg-light-surface-container-lowest focus:border-light-primary"
              />
            </div>
          </div>
          <span className="px-3.5 py-1.5 rounded-full bg-warning-container text-on-warning-container text-label-md font-medium">
            Human Approval Required
          </span>
        </>
      )}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Smart Resource Redistribution
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
          Connect facilities with surplus inventory to facilities facing predicted shortages.
        </p>
      </div>

      {/* Transfer Proposal Workflow Steps */}
      <section className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm">
        <h2 className="text-title-md text-light-on-surface mb-3">AI Verification &amp; Approval Pipeline</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-center">
          <div className="p-2.5 rounded-md bg-success-container/60 text-on-success-container text-label-sm">1. Detect Shortage</div>
          <div className="p-2.5 rounded-md bg-success-container/60 text-on-success-container text-label-sm">2. Identify Donor</div>
          <div className="p-2.5 rounded-md bg-success-container/60 text-on-success-container text-label-sm">3. Safety Stock</div>
          <div className="p-2.5 rounded-md bg-success-container/60 text-on-success-container text-label-sm">4. Verify Expiry</div>
          <div className="p-2.5 rounded-md bg-success-container/60 text-on-success-container text-label-sm">5. Transit Time</div>
          <div className="p-2.5 rounded-md bg-success-container/60 text-on-success-container text-label-sm">6. Calc Surplus</div>
          <div className="p-2.5 rounded-md bg-light-primary-container text-light-on-primary-container text-label-sm font-semibold">7. Proposal Ready</div>
          <div className="p-2.5 rounded-md bg-warning-container text-on-warning-container text-label-sm font-semibold">8. Human Approval</div>
        </div>
      </section>

      {/* Matching Recommendation Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredProposals.map((prop) => {
          const currentState = states[prop.id] ?? 'Pending';
          return (
            <article
              key={prop.id}
              className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-5 ms-card"
            >
              <header className="flex items-start justify-between gap-3">
                <div>
                  {renderStatusBadge(currentState)}
                  <h3 className="font-title text-title-lg text-light-on-surface">{prop.medicine}</h3>
                  <p className="text-body-sm text-light-on-surface-variant">{prop.route}</p>
                </div>
                <span
                  className={`inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-1 rounded-full text-label-md ${
                    prop.riskStyle === 'error'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  {prop.riskLabel}
                </span>
              </header>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-md bg-light-surface-container-low/70 border border-light-outline-variant/40">
                <div>
                  <p className="text-label-sm text-light-on-surface-variant">Donor Facility</p>
                  <p className="text-body-md font-semibold">{prop.donor}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-variant">Receiver Facility</p>
                  <p className="text-body-md font-semibold">{prop.receiver}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-variant">Transferable Stock</p>
                  <p className="text-body-md font-semibold tabular-nums">{prop.transferable}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-variant">Recommended Transfer</p>
                  <p className="text-body-md font-semibold text-light-primary tabular-nums">{prop.recommended}</p>
                </div>
              </div>

              <p className="text-body-md text-light-on-surface-variant">
                <strong>Expected Benefit:</strong> {prop.benefit}
              </p>

              <footer className="flex flex-wrap items-center gap-x-2.5 gap-y-4">
                <button
                  type="button"
                  onClick={() => handleDecision(prop.id, prop.medicine, 'Approved')}
                  className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary text-label-lg hover:opacity-90 ms-btn"
                >
                  Approve Transfer
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(prop.id, prop.medicine, 'Rejected')}
                  className="px-4 py-2 rounded-full border border-light-error text-light-error text-label-lg hover:bg-light-error-container ms-btn"
                >
                  Reject Proposal
                </button>
                <button
                  type="button"
                  onClick={() => detailModalRef.current?.showModal()}
                  className="px-4 py-2 rounded-full border border-light-outline-variant text-light-on-surface text-label-lg ml-auto ms-btn"
                >
                  View Details
                </button>
              </footer>
            </article>
          );
        })}
      </section>

      {/* Proposal Detail Modal */}
      <dialog
        ref={detailModalRef}
        id="proposal-detail-modal"
        className="rounded-xl bg-light-surface-container-lowest/95 backdrop-blur-xl p-6 max-w-lg w-full border border-light-outline-variant/60 shadow-2xl backdrop:bg-light-scrim/40"
      >
        <header className="flex items-center justify-between mb-4">
          <h2 className="font-title text-title-lg text-light-on-surface">Transfer Verification Checklist</h2>
          <button
            type="button"
            onClick={() => detailModalRef.current?.close()}
            className="w-8 h-8 rounded-full hover:bg-light-surface-container inline-flex items-center justify-center"
          >
            <MaterialIcon name="close" className="text-[20px]" />
          </button>
        </header>
        <ul className="flex flex-col gap-2.5 text-body-md text-light-on-surface-variant mb-6">
          <li className="flex items-center gap-2">
            <MaterialIcon name="check_circle" className="text-[18px] text-success" />
            Donor safety stock remains above 14-day threshold
          </li>
          <li className="flex items-center gap-2">
            <MaterialIcon name="check_circle" className="text-[18px] text-success" />
            Batch expiry verified (100+ days remaining)
          </li>
          <li className="flex items-center gap-2">
            <MaterialIcon name="check_circle" className="text-[18px] text-success" />
            Cold-chain courier available within 20 minutes
          </li>
        </ul>
        <footer className="flex justify-end">
          <button
            type="button"
            onClick={() => detailModalRef.current?.close()}
            className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary text-label-lg ms-btn"
          >
            Close
          </button>
        </footer>
      </dialog>

      <Toast message={toastMsg} />
    </AppShell>
  );
};
