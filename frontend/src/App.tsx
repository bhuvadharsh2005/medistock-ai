import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AppStateProvider } from './hooks/useAppState';
import { ErrorBoundary } from './components/ErrorBoundary';
import { apiClient } from './services/api';

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);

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

const ProtectedRoute: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const [hasAuth, setHasAuth] = useState<boolean>(
    () => apiClient.hasToken() || (import.meta.env.DEV && !apiClient.isLoggedOut())
  );

  useEffect(() => {
    const syncAuth = () => {
      setHasAuth(apiClient.hasToken() || (import.meta.env.DEV && !apiClient.isLoggedOut()));
    };
    const handleRequired = () => {
      setHasAuth(false);
      navigate('/login', { replace: true });
    };
    window.addEventListener('medistock:auth-changed', syncAuth);
    window.addEventListener('medistock:auth-required', handleRequired);
    return () => {
      window.removeEventListener('medistock:auth-changed', syncAuth);
      window.removeEventListener('medistock:auth-required', handleRequired);
    };
  }, [navigate]);

  if (!hasAuth) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AppStateProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardOverview /></ProtectedRoute>} />
              <Route path="/inventory" element={<ProtectedRoute><MedicineInventory /></ProtectedRoute>} />
              <Route path="/facilities" element={<ProtectedRoute><HealthcareNetwork /></ProtectedRoute>} />
              <Route path="/stockout-predictions" element={<ProtectedRoute><StockoutPredictions /></ProtectedRoute>} />
              <Route path="/expiry-intelligence" element={<ProtectedRoute><ExpiryIntelligence /></ProtectedRoute>} />
              <Route path="/smart-redistribution" element={<ProtectedRoute><SmartRedistribution /></ProtectedRoute>} />
              <Route path="/procurement" element={<ProtectedRoute><ProcurementPlanning /></ProtectedRoute>} />
              <Route path="/ai-decision-center" element={<ProtectedRoute><AIDecisionCenter /></ProtectedRoute>} />
              <Route path="/reports" element={<ProtectedRoute><ReportsAnalytics /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><SettingsPreferences /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppStateProvider>
    </ErrorBoundary>
  );
};

export default App;
