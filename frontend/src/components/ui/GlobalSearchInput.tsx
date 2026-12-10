import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { INITIAL_INVENTORY, STOCKOUT_RISK_QUEUE } from '../../data/mockData';
import { MaterialIcon } from '../MaterialIcon';
import { apiClient, type BackendSearchResponse } from '../../services/api';

interface SearchResultItem {
  readonly id: string;
  readonly category: 'Medicine Batch' | 'Stockout Risk' | 'Page';
  readonly title: string;
  readonly detail: string;
  readonly badge?: string;
  readonly to: string;
}

const APP_PAGES: readonly { readonly title: string; readonly detail: string; readonly to: string }[] = [
  { title: 'Medicine Inventory', detail: 'View & manage batch-level stock across network facilities', to: '/inventory' },
  { title: 'Healthcare Network', detail: 'Regional supply topology & facility health scores', to: '/facilities' },
  { title: 'Stockout Predictions', detail: 'Depletion curves & What-if demand simulation', to: '/stockout-predictions' },
  { title: 'Expiry Intelligence', detail: 'FEFO prioritization & 7/30/90-day expiry tracking', to: '/expiry-intelligence' },
  { title: 'Smart Redistribution', detail: 'Approve AI transfer proposals between facilities', to: '/smart-redistribution' },
  { title: 'Procurement Planning', detail: 'Dynamic reorder points & transparent order formulas', to: '/procurement' },
  { title: 'AI Decision Center', detail: 'Explainable AI reasoning & scenario comparison', to: '/ai-decision-center' },
  { title: 'Reports & Analytics', detail: 'Export CSV & PDF supply chain reports', to: '/reports' },
  { title: 'Settings & Preferences', detail: 'Facility defaults, safety floor & notification rules', to: '/settings' },
];

export interface GlobalSearchInputProps {
  readonly value: string;
  readonly onChange: (val: string) => void;
  readonly placeholder?: string;
}

export const GlobalSearchInput: React.FC<GlobalSearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Search medicines, facilities, batches...',
}) => {
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocused(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const q = value.trim().toLowerCase();
  const [liveSearch, setLiveSearch] = useState<BackendSearchResponse | null>(null);

  useEffect(() => {
    if (!q) {
      setLiveSearch(null);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      apiClient
        .search(q)
        .then((res) => {
          if (active) setLiveSearch(res);
        })
        .catch(() => {
          if (active) setLiveSearch(null);
        });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [q]);

  const results: SearchResultItem[] = useMemo(() => {
    if (!q) return [];
    const items: SearchResultItem[] = [];

    if (liveSearch) {
      for (const b of liveSearch.batches) {
        items.push({
          id: `batch-${b.id}`,
          category: 'Medicine Batch',
          title: `${b.name} (${b.batch})`,
          detail: `${b.facility} · ${b.qty} units`,
          badge: b.status,
          to: `/inventory?facility=${encodeURIComponent(b.facility)}`,
        });
      }
      for (const a of liveSearch.alerts) {
        items.push({
          id: `alert-${a.id}`,
          category: 'Stockout Risk',
          title: a.title,
          detail: a.batch_code ? `Batch ${a.batch_code}` : 'Active alert',
          badge: a.severity,
          to: '/stockout-predictions',
        });
      }
      for (const f of liveSearch.facilities) {
        items.push({
          id: `fac-${f.id}`,
          category: 'Page',
          title: f.name,
          detail: `${f.type} · ${f.status}`,
          to: `/inventory?facility=${encodeURIComponent(f.name)}`,
        });
      }
      for (const p of APP_PAGES) {
        if (p.title.toLowerCase().includes(q) || p.detail.toLowerCase().includes(q)) {
          items.push({ id: `page-${p.to}`, category: 'Page', title: p.title, detail: p.detail, to: p.to });
        }
      }
      return items.slice(0, 8);
    }

    for (const b of INITIAL_INVENTORY) {
      if (
        b.name.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.batch.toLowerCase().includes(q) ||
        b.facility.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      ) {
        items.push({
          id: `inv-${b.id}`,
          category: 'Medicine Batch',
          title: `${b.name} (${b.id})`,
          detail: `${b.facility} · Batch ${b.batch} · ${b.qty.toLocaleString()} units (${b.daily}/day)`,
          badge: b.status,
          to: `/inventory?facility=${encodeURIComponent(b.facility)}`,
        });
      }
    }

    for (const r of STOCKOUT_RISK_QUEUE) {
      if (
        r.medicine.toLowerCase().includes(q) ||
        r.facility.toLowerCase().includes(q) ||
        r.riskLevel.toLowerCase().includes(q)
      ) {
        items.push({
          id: `risk-${r.medicine}`,
          category: 'Stockout Risk',
          title: `${r.medicine} — ${r.daysLeft} left`,
          detail: `${r.facility} · ${r.currentStock} vs ${r.leadTime} lead time`,
          badge: r.riskLevel,
          to: '/stockout-predictions',
        });
      }
    }

    for (const p of APP_PAGES) {
      if (p.title.toLowerCase().includes(q) || p.detail.toLowerCase().includes(q)) {
        items.push({
          id: `page-${p.to}`,
          category: 'Page',
          title: p.title,
          detail: p.detail,
          to: p.to,
        });
      }
    }

    return items.slice(0, 7);
  }, [q]);

  const showDropdown = focused && q.length > 0;

  return (
    <div ref={containerRef} className="relative flex-1">
      <MaterialIcon
        name="search"
        className="text-[18px] text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
      />
      <input
        id="global-search"
        type="search"
        value={value}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setFocused(true);
        }}
        placeholder={placeholder}
        className="w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-1 focus:ring-light-primary"
      />

      {showDropdown && (
        <div
          role="region"
          aria-label="Search results"
          className="absolute left-0 right-0 z-50 mt-2 rounded-md bg-light-surface-container-lowest/95 backdrop-blur-xl border border-light-outline-variant/60 shadow-xl p-2 flex flex-col gap-1 ms-fade-up"
        >
          {results.length === 0 ? (
            <div className="px-3 py-4 text-center text-body-sm text-light-on-surface-variant">
              No matching medicines, facilities, or batches found for &ldquo;{value}&rdquo;.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setFocused(false);
                  navigate(item.to);
                }}
                className="w-full text-left px-3 py-2 rounded-DEFAULT hover:bg-light-surface-container transition-colors duration-150 flex items-start justify-between gap-3"
              >
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-label-sm text-light-primary font-medium">{item.category}</span>
                    <span className="text-label-md font-semibold text-light-on-surface truncate">
                      {item.title}
                    </span>
                  </div>
                  <span className="text-body-sm text-light-on-surface-variant truncate">
                    {item.detail}
                  </span>
                </div>
                {item.badge && (
                  <span className="px-2 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant text-label-sm shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
