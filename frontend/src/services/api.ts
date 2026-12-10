export const API_BASE_URL = '/api';
const API_V1 = `${API_BASE_URL}/v1`;
const TOKEN_STORAGE_KEY = 'medistock_dev_token';
const LOGGED_OUT_KEY = 'medistock_logged_out';

function emitAuthEvent(name: 'medistock:auth-required' | 'medistock:auth-changed' | 'medistock:api-offline' | 'medistock:api-online') {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(name));
  }
}

async function ensureAuthToken(): Promise<string | null> {
  try {
    const cached = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (cached) return cached;

    // Public demo auto-login (enabled server-side via ALLOW_DEMO_LOGIN).
    // No password required, so it works even if the DB password is stale.
    const demo = await fetch(`${API_V1}/auth/demo-login`, { method: 'POST' });
    if (demo.ok) {
      const data = await demo.json();
      if (data?.access_token) {
        window.sessionStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
        window.sessionStorage.removeItem(LOGGED_OUT_KEY);
        emitAuthEvent('medistock:auth-changed');
        return data.access_token as string;
      }
    }

    // Local development fallback.
    if (import.meta.env.DEV) {
      const resp = await fetch(`${API_V1}/auth/dev-token`, { method: 'POST' });
      if (resp.ok) {
        const data = await resp.json();
        if (data?.access_token) {
          window.sessionStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
          emitAuthEvent('medistock:auth-changed');
          return data.access_token as string;
        }
      }
    }

    emitAuthEvent('medistock:auth-required');
  } catch {
    emitAuthEvent('medistock:api-offline');
  }
  return null;
}

async function apiRequest<T>(path: string, options: RequestInit = {}, needsAuth = true): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (needsAuth) {
    const token = await ensureAuthToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let resp: Response;
  try {
    resp = await fetch(`${API_V1}${path}`, { ...options, headers });
  } catch (err) {
    emitAuthEvent('medistock:api-offline');
    throw err;
  }

  if (resp.status >= 500) {
    emitAuthEvent('medistock:api-offline');
  } else {
    emitAuthEvent('medistock:api-online');
  }

  if (resp.status === 401 && needsAuth) {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    const fresh = await ensureAuthToken();
    if (fresh) {
      headers.set('Authorization', `Bearer ${fresh}`);
      const retry = await fetch(`${API_V1}${path}`, { ...options, headers });
      if (!retry.ok) {
        const err = await retry.json().catch(() => ({}));
        throw new Error(err.detail || `Request failed (${retry.status})`);
      }
      return retry.json() as Promise<T>;
    }
    emitAuthEvent('medistock:auth-required');
  }

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.detail || `Request failed (${resp.status})`);
  }
  return resp.json() as Promise<T>;
}

export interface BackendPreferences {
  default_scope: string;
  safety_stock_floor_days: number;
  stockout_alerts_enabled: boolean;
  expiry_alerts_enabled: boolean;
  redistribution_alerts_enabled: boolean;
}

export interface BackendAlert {
  id: number;
  severity: string;
  category: string;
  title: string;
  message: string;
  facility_name: string | null;
  batch_code: string | null;
  is_dismissed: boolean;
}

export interface BackendBatch {
  id: number;
  sku: string;
  name: string;
  category: string;
  facility: string;
  batch: string;
  qty: number;
  daily: number;
  days_of_cover: number;
  expiry: string;
  expiry_iso: string;
  status: 'Healthy' | 'Low Stock' | 'Critical' | 'Near Expiry';
  supplier: string;
  lead: number;
}

export interface BackendProposal {
  id: number;
  proposal_code: string;
  medicine: string;
  donor_facility: string;
  receiver_facility: string;
  transferable_stock: number;
  recommended_qty: number;
  transit_minutes: number;
  risk_tag: string;
  expected_benefit: string;
  safety_floor_days_used: number;
  status: 'pending' | 'approved' | 'rejected';
}

export interface BackendProcurementLine {
  id: number;
  medicine: string;
  facility: string;
  stock: number;
  demand30d: number;
  safety: number;
  reorderPt: number;
  transferCredit: number;
  orderQty: number;
  priority: 'Urgent' | 'High' | 'Standard';
  status: 'pending' | 'approved';
}

export interface ForecastResponse {
  horizon_key: '7D' | '30D' | '90D';
  model_name: string;
  threshold_units: number;
  metrics?: {
    mae: number;
    mape: number;
    confidence_level: string;
  };
  points: Array<{
    period: string;
    historical: number | null;
    predicted: number | null;
    threshold: number;
    inventory: number | null;
    ci_low?: number;
    ci_high?: number;
  }>;
}

export interface BackendDashboardSummary {
  reference_date: string;
  facility_scope: string;
  total_facilities: number;
  medicines_tracked: number;
  total_batches: number;
  stockout_risks: number;
  critical_risks: number;
  near_expiry_batches: number;
  near_expiry_units: number;
  ai_savings_usd: number;
  unread_alerts: number;
  health_breakdown: {
    healthy: number;
    low_stock: number;
    near_expiry: number;
    critical: number;
  };
  status_counts: Record<string, number>;
}

export interface BackendActivityEvent {
  id: number;
  actor_name: string;
  action_type: string;
  summary: string;
  facility_name: string | null;
  created_at: string;
}

export interface BackendFacility {
  id: number;
  code: string;
  name: string;
  facility_type: string;
  region: string;
  is_hub: boolean;
  bed_count: number;
  cold_chain_capacity: number;
  status: 'Operational' | 'At Risk' | 'Warning';
  batch_count: number;
  total_units: number;
  health_score: number;
}

export interface BackendRiskItem {
  batch_id: number;
  batch_code: string;
  medicine: string;
  facility: string;
  current_stock: number;
  daily_use: number;
  days_left: number;
  lead_time: number;
  stockout_date: string;
  risk_level: 'Critical' | 'High' | 'Medium' | 'Healthy';
  explanation: string;
}

export interface BackendExpiryItem {
  batch_id: number;
  batch_code: string;
  medicine: string;
  facility: string;
  qty_on_hand: number;
  daily_use: number;
  expiry: string;
  days_to_expiry: number;
  expected_use_before_expiry: number;
  surplus_units: number;
  window_bucket: string;
  recommended_action: string;
}

export interface BackendDecisionsResponse {
  safety_floor_days: number;
  ranked_decisions: Array<{
    id: number;
    title: string;
    risk_tag: string;
    recommended_qty: number;
    explanation: string;
    status: string;
  }>;
  top_risks: BackendRiskItem[];
}

export interface BackendSearchResponse {
  batches: BackendBatch[];
  facilities: Array<{ id: number; name: string; type: string; status: string }>;
  alerts: Array<{ id: number; title: string; severity: string; batch_code: string | null }>;
}

export const apiClient = {
  hasToken: () => {
    try {
      return Boolean(window.sessionStorage.getItem(TOKEN_STORAGE_KEY));
    } catch {
      return false;
    }
  },
  isLoggedOut: () => {
    try {
      return window.sessionStorage.getItem(LOGGED_OUT_KEY) === '1';
    } catch {
      return false;
    }
  },
  logout: () => {
    try {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      window.sessionStorage.setItem(LOGGED_OUT_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    emitAuthEvent('medistock:auth-changed');
    emitAuthEvent('medistock:auth-required');
  },
  login: async (email: string, password: string) => {
    const resp = await fetch(`${API_V1}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.detail || 'Invalid credentials');
    }
    const data = await resp.json();
    if (data?.access_token) {
      window.sessionStorage.removeItem(LOGGED_OUT_KEY);
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
      emitAuthEvent('medistock:auth-changed');
    }
    return data as { access_token: string; user_name: string; role: string };
  },
  ensureToken: ensureAuthToken,
  devLogin: async () => {
    window.sessionStorage.removeItem(LOGGED_OUT_KEY);
    const token = await ensureAuthToken();
    if (!token) {
      throw new Error('Demo/Dev login unavailable');
    }
    return token;
  },
  getMe: () => apiRequest<{ full_name: string; role: string; preferences: BackendPreferences }>('/me', {}, true),
  updatePreferences: (prefs: BackendPreferences) =>
    apiRequest<BackendPreferences>('/me/preferences', { method: 'PUT', body: JSON.stringify(prefs) }, true),

  getAlerts: () => apiRequest<BackendAlert[]>('/alerts'),
  dismissAlert: (id: number) => apiRequest<{ id: number; is_dismissed: boolean }>(`/alerts/${id}/dismiss`, { method: 'PATCH' }),

  getDashboardSummary: (facility?: string) => {
    const q = facility && !facility.startsWith('All ') ? `?facility=${encodeURIComponent(facility)}` : '';
    return apiRequest<BackendDashboardSummary>(`/dashboard/summary${q}`);
  },
  getActivity: (limit = 15) => apiRequest<BackendActivityEvent[]>(`/activity?limit=${limit}`),
  getFacilities: () => apiRequest<BackendFacility[]>('/facilities'),
  createFacility: (payload: {
    name: string;
    facility_type: string;
    region: string;
    is_hub?: boolean;
    bed_count?: number;
    cold_chain_capacity?: number;
  }) => apiRequest<{ id: number; code: string; name: string; region: string; status: string }>('/facilities', { method: 'POST', body: JSON.stringify(payload) }, true),
  updateFacility: (
    id: number,
    payload: {
      facility_type?: string;
      status?: 'Operational' | 'At Risk' | 'Warning';
      bed_count?: number;
      cold_chain_capacity?: number;
    }
  ) => apiRequest<{ id: number; name: string; status: string; facility_type: string }>(`/facilities/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, true),
  getTopology: () =>
    apiRequest<{
      nodes: Array<{ id: number; name: string; is_hub: boolean; status: string }>;
      corridors: Array<{ id: number; from: string; to: string; transit_minutes: number; cold_chain_enabled: boolean }>;
    }>('/topology'),
  getRisks: (horizonDays = 14, facility?: string) => {
    const params = new URLSearchParams({ horizon_days: String(horizonDays) });
    if (facility && !facility.startsWith('All ')) params.set('facility', facility);
    return apiRequest<BackendRiskItem[]>(`/risks?${params.toString()}`);
  },
  getExpiry: (windowDays = 90, facility?: string) => {
    const params = new URLSearchParams({ window_days: String(windowDays) });
    if (facility && !facility.startsWith('All ')) params.set('facility', facility);
    return apiRequest<BackendExpiryItem[]>(`/expiry?${params.toString()}`);
  },
  getDecisions: () => apiRequest<BackendDecisionsResponse>('/decisions'),
  queryAssistant: (query: string) =>
    apiRequest<{ answer: string; citations: string[]; link?: { label: string; to: string } }>(
      '/assistant/query',
      { method: 'POST', body: JSON.stringify({ query }) }
    ),
  search: (q: string) => apiRequest<BackendSearchResponse>(`/search?q=${encodeURIComponent(q)}`),
  createSupportTicket: (payload: { subject: string; message: string; contact_channel?: 'in_app' | 'email' | 'whatsapp' }) =>
    apiRequest<{ id: number; subject: string; status: string; created_at: string }>(
      '/support-tickets',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  getForecast: (horizon: '7D' | '30D' | '90D', facility?: string, medicine?: string) => {
    const params = new URLSearchParams({ horizon });
    if (facility) params.set('facility', facility);
    if (medicine) params.set('medicine', medicine);
    return apiRequest<ForecastResponse>(`/forecasts?${params.toString()}`);
  },

  getBatches: () => apiRequest<BackendBatch[]>('/batches'),
  createBatch: (payload: {
    sku?: string;
    name: string;
    category: string;
    facility: string;
    batch: string;
    qty: number;
    daily: number;
    expiry: string;
    supplier: string;
    lead: number;
  }) => apiRequest<BackendBatch>('/batches', { method: 'POST', body: JSON.stringify(payload) }, true),
  restockBatch: (id: number, amount = 100) =>
    apiRequest<BackendBatch>(`/batches/${id}/restock?amount=${amount}`, { method: 'POST' }, true),
  voidBatch: (id: number) => apiRequest<{ id: number; status: string }>(`/batches/${id}`, { method: 'DELETE' }, true),

  getTransferProposals: () => apiRequest<BackendProposal[]>('/transfers/proposals'),
  decideTransferProposal: (id: number, decision: 'approved' | 'rejected', comment?: string) =>
    apiRequest<{ id: number; proposal_code: string; status: string }>(
      `/transfers/proposals/${id}/decision`,
      { method: 'POST', body: JSON.stringify({ decision, comment }) },
      true
    ),

  getProcurementLines: () => apiRequest<BackendProcurementLine[]>('/procurement/lines'),
  runProcurement: () => apiRequest<BackendProcurementLine[]>('/procurement/run', { method: 'POST' }, true),
  approveProcurementLine: (id: number) =>
    apiRequest<{ id: number; po_number: string; status: string }>(
      `/procurement/lines/${id}/approve`,
      { method: 'POST' },
      true
    ),

  downloadReport: async (slug: string, format: 'csv' | 'pdf', facility = 'All Facilities', period = '30d') => {
    const params = new URLSearchParams({ format, facility, period });
    const headers = new Headers();
    const token = await ensureAuthToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const resp = await fetch(`${API_V1}/reports/${encodeURIComponent(slug)}?${params.toString()}`, { headers });
    if (!resp.ok) throw new Error(`Export failed (${resp.status})`);
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medistock-${slug}.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
