import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeForecastInsights, getForecastSeries } from '../data/forecastData';
import { apiClient } from '../services/api';

describe('forecastData deterministic calculations', () => {
  it('produces reproducible series and insights for 30d network view', () => {
    const s1 = getForecastSeries('30d', 'all', 'all');
    const s2 = getForecastSeries('30d', 'all', 'all');
    expect(s1).toEqual(s2);
    expect(s1.points.length).toBeGreaterThanOrEqual(6);
    expect(s1.threshold).toBe(450);

    const insights = computeForecastInsights(s1);
    expect(insights?.avgHistorical).toBeGreaterThan(0);
    expect(insights?.nextPeriodPredicted).toBeGreaterThan(0);
  });
});

describe('apiClient authentication and error handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('attaches Bearer token and surfaces backend detail on error', async () => {
    const storage: Record<string, string> = { medistock_dev_token: 'test-jwt-token' };
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (k: string) => storage[k] ?? null,
        setItem: (k: string, v: string) => {
          storage[k] = v;
        },
        removeItem: (k: string) => {
          delete storage[k];
        },
      },
      dispatchEvent: vi.fn(),
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ detail: "Batch code 'B-2026-412' already exists" }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiClient.createBatch({
        sku: 'MED-999',
        name: 'Test Med',
        category: 'Emergency',
        facility: 'Metro General',
        batch: 'B-2026-412',
        qty: 10,
        daily: 2,
        expiry: '2027-01-01',
        supplier: 'VitalRx Labs',
        lead: 3,
      })
    ).rejects.toThrow("Batch code 'B-2026-412' already exists");

    const [, init] = fetchMock.mock.calls[0];
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer test-jwt-token');
  });
});
