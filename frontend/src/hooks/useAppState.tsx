import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient, type BackendAlert } from '../services/api';

export interface UserPreferences {
  readonly defaultNetworkScope: string;
  readonly safetyStockFloorDays: number;
  readonly criticalStockoutAlerts: boolean;
  readonly nearExpiryWarnings: boolean;
  readonly aiRedistributionProposals: boolean;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  defaultNetworkScope: 'All Facilities',
  safetyStockFloorDays: 7,
  criticalStockoutAlerts: true,
  nearExpiryWarnings: true,
  aiRedistributionProposals: true,
};

const STORAGE_KEY = 'medistock_preferences_v1';

function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

interface AppStateContextValue {
  readonly preferences: UserPreferences;
  readonly savePreferences: (next: UserPreferences) => void;
  readonly alertCount: number;
  readonly alerts: readonly BackendAlert[];
  readonly dismissAlerts: () => void;
  readonly apiOffline: boolean;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export const AppStateProvider: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);
  const [alerts, setAlerts] = useState<BackendAlert[]>([]);
  const [alertCount, setAlertCount] = useState<number>(4);
  const [apiOffline, setApiOffline] = useState<boolean>(false);

  useEffect(() => {
    const onOffline = () => setApiOffline(true);
    const onOnline = () => setApiOffline(false);
    window.addEventListener('medistock:api-offline', onOffline);
    window.addEventListener('medistock:api-online', onOnline);
    return () => {
      window.removeEventListener('medistock:api-offline', onOffline);
      window.removeEventListener('medistock:api-online', onOnline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .getMe()
      .then((me) => {
        if (!active) return;
        const p = me.preferences;
        const synced: UserPreferences = {
          defaultNetworkScope: p.default_scope,
          safetyStockFloorDays: p.safety_stock_floor_days,
          criticalStockoutAlerts: p.stockout_alerts_enabled,
          nearExpiryWarnings: p.expiry_alerts_enabled,
          aiRedistributionProposals: p.redistribution_alerts_enabled,
        };
        setPreferences(synced);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(synced));
        } catch {
          // Ignore storage errors
        }
      })
      .catch(() => {
        // Offline fallback keeps localStorage preferences
      });

    apiClient
      .getAlerts()
      .then((rows) => {
        if (!active) return;
        setAlerts(rows);
        setAlertCount(rows.length);
      })
      .catch(() => {
        // Offline fallback keeps default badge count
      });

    return () => {
      active = false;
    };
  }, []);

  const savePreferences = (next: UserPreferences) => {
    setPreferences(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
    apiClient
      .updatePreferences({
        default_scope: next.defaultNetworkScope,
        safety_stock_floor_days: next.safetyStockFloorDays,
        stockout_alerts_enabled: next.criticalStockoutAlerts,
        expiry_alerts_enabled: next.nearExpiryWarnings,
        redistribution_alerts_enabled: next.aiRedistributionProposals,
      })
      .catch(() => {
        // Offline fallback already saved to localStorage
      });
  };

  const dismissAlerts = () => {
    setAlertCount(0);
    const toDismiss = [...alerts];
    setAlerts([]);
    toDismiss.forEach((a) => {
      apiClient.dismissAlert(a.id).catch(() => {});
    });
  };

  return (
    <AppStateContext.Provider value={{ preferences, savePreferences, alertCount, alerts, dismissAlerts, apiOffline }}>
      {children}
    </AppStateContext.Provider>
  );
};

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return ctx;
}
