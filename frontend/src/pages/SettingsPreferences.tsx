import React, { useState } from 'react';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { PillSelect, SelectOption } from '../components/ui/PillSelect';
import { Toast } from '../components/ui/Toast';
import { useToast } from '../hooks/useToast';
import { useAppState } from '../hooks/useAppState';

const NETWORK_SCOPE_OPTIONS: readonly SelectOption[] = [
  { value: 'All 24 Facilities', label: 'All 24 Facilities', subtitle: 'Full regional network' },
  { value: 'Metro General Hospital', label: 'Metro General Hospital', subtitle: 'Acute Hospital' },
  { value: 'St. Jude Regional', label: 'St. Jude Regional', subtitle: 'Regional Hub' },
  { value: 'Mercy Valley Clinic', label: 'Mercy Valley Clinic', subtitle: 'Community Clinic' },
  { value: 'Northside Pharmacy Hub', label: 'Northside Pharmacy Hub', subtitle: 'Pharmacy Depot' },
];

export const SettingsPreferences: React.FC = () => {
  const { preferences, savePreferences } = useAppState();
  const [networkScope, setNetworkScope] = useState(preferences.defaultNetworkScope);
  const [safetyFloor, setSafetyFloor] = useState(preferences.safetyStockFloorDays);
  const [criticalAlerts, setCriticalAlerts] = useState(preferences.criticalStockoutAlerts);
  const [expiryWarnings, setExpiryWarnings] = useState(preferences.nearExpiryWarnings);
  const [aiProposals, setAiProposals] = useState(preferences.aiRedistributionProposals);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { toastMsg, showToast } = useToast();

  const handleSave = () => {
    if (Number.isNaN(safetyFloor) || safetyFloor < 1 || safetyFloor > 90) {
      setErrorMsg('Safety Stock Floor must be between 1 and 90 days.');
      return;
    }
    setErrorMsg(null);
    savePreferences({
      defaultNetworkScope: networkScope,
      safetyStockFloorDays: safetyFloor,
      criticalStockoutAlerts: criticalAlerts,
      nearExpiryWarnings: expiryWarnings,
      aiRedistributionProposals: aiProposals,
    });
    showToast('Preferences saved');
  };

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
            <span className="font-label text-label-md text-light-on-surface-variant">
              Workspace Configuration
            </span>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary text-label-lg ms-btn"
          >
            Save Changes
          </button>
        </>
      )}
    >
      <div className="flex flex-col gap-6 max-w-4xl">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Settings &amp; Preferences</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Manage your user profile, facility defaults, alert thresholds, and role permissions.
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="p-3 rounded-md bg-light-error-container text-light-on-error-container text-body-sm">
            {errorMsg}
          </div>
        )}

        {/* Profile Card */}
        <section className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col sm:flex-row items-center gap-5 ms-card">
          <img src="/assets/avatar_elena.jpg" alt="Dr. Elena Vance" className="w-16 h-16 rounded-full object-cover" />
          <div className="flex-1 text-center sm:text-left">
            <h2 className="font-title text-title-lg text-light-on-surface">Dr. Elena Vance</h2>
            <p className="text-body-md text-light-on-surface-variant">
              Regional Supply Chain Director · Role: Authorized Transfer Approver
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container text-label-md whitespace-nowrap shrink-0">
            Verified Approver
          </span>
        </section>

        {/* Preferences Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 ms-card">
            <h2 className="font-title text-title-lg text-light-on-surface">Facility Preferences</h2>
            <div>
              <label className="block text-label-md text-light-on-surface-variant mb-1">Default Network Scope</label>
              <PillSelect
                ariaLabel="Default Network Scope"
                value={networkScope}
                options={NETWORK_SCOPE_OPTIONS}
                onChange={setNetworkScope}
                variant="field"
              />
            </div>
            <div>
              <label className="block text-label-md text-light-on-surface-variant mb-1">
                Safety Stock Floor (days)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={safetyFloor}
                onChange={(e) => setSafetyFloor(Number(e.target.value))}
                className="w-full rounded-DEFAULT border-light-outline-variant text-body-md tabular-nums"
              />
            </div>
          </article>

          <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 ms-card">
            <h2 className="font-title text-title-lg text-light-on-surface">Notification Preferences</h2>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-body-md">Critical stockout alerts (&lt; 5 days)</span>
              <input
                type="checkbox"
                checked={criticalAlerts}
                onChange={(e) => setCriticalAlerts(e.target.checked)}
                className="rounded text-light-primary focus:ring-light-primary"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-body-md">Near-expiry batch warnings (30 days)</span>
              <input
                type="checkbox"
                checked={expiryWarnings}
                onChange={(e) => setExpiryWarnings(e.target.checked)}
                className="rounded text-light-primary focus:ring-light-primary"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-body-md">AI redistribution proposals</span>
              <input
                type="checkbox"
                checked={aiProposals}
                onChange={(e) => setAiProposals(e.target.checked)}
                className="rounded text-light-primary focus:ring-light-primary"
              />
            </label>
          </article>
        </section>
      </div>

      <Toast message={toastMsg} />
    </AppShell>
  );
};
