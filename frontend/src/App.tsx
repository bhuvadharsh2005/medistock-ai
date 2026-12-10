import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppStateProvider } from './hooks/useAppState';
import { ErrorBoundary } from './components/ErrorBoundary';
import { apiClient } from './services/api';

const DashboardOverview = lazy(() =>
  import('./pages/DashboardOverview').then((m) => ({ default: m.DashboardOverview }))
);
const MedicineInventory = lazy(() =>
  import('./pages/MedicineInventory').then((m) => ({ default: m.MedicineInventory }))
);
const HealthcareNetwork = lazy(() =>
  import('./pages/HealthcareNetwork').then((m) => ({ default: m.HealthcareNetwork }))
);
const StockoutPredictions = lazy(() =>
  import('./pages/StockoutPredictions').then((m) => ({ default: m.StockoutPredictions }))
);
const ExpiryIntelligence = lazy(() =>
  import('./pages/ExpiryIntelligence').then((m) => ({ default: m.ExpiryIntelligence }))
);
const SmartRedistribution = lazy(() =>
  import('./pages/SmartRedistribution').then((m) => ({ default: m.SmartRedistribution }))
);
const ProcurementPlanning = lazy(() =>
  import('./pages/ProcurementPlanning').then((m) => ({ default: m.ProcurementPlanning }))
);
const AIDecisionCenter = lazy(() =>
  import('./pages/AIDecisionCenter').then((m) => ({ default: m.AIDecisionCenter }))
);
const ReportsAnalytics = lazy(() =>
  import('./pages/ReportsAnalytics').then((m) => ({ default: m.ReportsAnalytics }))
);
const SettingsPreferences = lazy(() =>
  import('./pages/SettingsPreferences').then((m) => ({ default: m.SettingsPreferences }))
);

const RouteLoader: React.FC = () => (
  <div className="min-h-screen bg-light-surface flex items-center justify-center p-6">
    <div className="px-5 py-3 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm text-label-md text-light-on-surface-variant">
      Loading MediStock AI...
    </div>
  </div>
);

/**
 * The app auto-authenticates as the demo user through POST /auth/demo-login,
 * so there is no login page. Pages still send a real JWT and the backend keeps
 * enforcing RBAC.
 */
const AuthGate: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState<boolean>(() => apiClient.hasToken());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (apiClient.hasToken()) {
      setReady(true);
      return;
    }
    let active = true;
    apiClient
      .ensureToken()
      .then((token) => {
        if (!active) return;
        if (token) {
          setReady(true);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (failed) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center p-6">
        <div className="max-w-md px-6 py-5 rounded-lg border border-light-outline-variant/60 bg-light-error-container text-light-on-error-container text-body-md flex flex-col gap-3">
          <p className="font-label text-label-lg">Unable to start the demo</p>
          <p>
            The API could not issue a demo session. On a free hosting plan the backend may
            still be waking up — wait ~30s and retry.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="self-start px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return <RouteLoader />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AppStateProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoader />}>
            <AuthGate>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardOverview />} />
                <Route path="/inventory" element={<MedicineInventory />} />
                <Route path="/facilities" element={<HealthcareNetwork />} />
                <Route path="/stockout-predictions" element={<StockoutPredictions />} />
                <Route path="/expiry-intelligence" element={<ExpiryIntelligence />} />
                <Route path="/smart-redistribution" element={<SmartRedistribution />} />
                <Route path="/procurement" element={<ProcurementPlanning />} />
                <Route path="/ai-decision-center" element={<AIDecisionCenter />} />
                <Route path="/reports" element={<ReportsAnalytics />} />
                <Route path="/settings" element={<SettingsPreferences />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </AuthGate>
          </Suspense>
        </BrowserRouter>
      </AppStateProvider>
    </ErrorBoundary>
  );
};

export default App;
