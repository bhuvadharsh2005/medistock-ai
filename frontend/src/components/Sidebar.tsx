import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MaterialIcon } from './MaterialIcon';
import { apiClient } from '../services/api';

export interface SidebarNavItem {
  readonly label: string;
  readonly to: string;
  readonly icon: string;
}

export const PRIMARY_NAV_ITEMS: readonly SidebarNavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: 'grid_view' },
  { label: 'Inventory', to: '/inventory', icon: 'inventory_2' },
  { label: 'Facilities', to: '/facilities', icon: 'local_hospital' },
  { label: 'Stockout Predictions', to: '/stockout-predictions', icon: 'trending_down' },
  { label: 'Expiry Intelligence', to: '/expiry-intelligence', icon: 'event_busy' },
  { label: 'Smart Redistribution', to: '/smart-redistribution', icon: 'swap_horiz' },
  { label: 'Procurement Planning', to: '/procurement', icon: 'shopping_cart' },
  { label: 'AI Decision Center', to: '/ai-decision-center', icon: 'psychology' },
  { label: 'Reports & Analytics', to: '/reports', icon: 'bar_chart' },
];

export interface SidebarProps {
  readonly mobileOpen: boolean;
  readonly onCloseMobile: () => void;
  readonly onOpenNotifications: () => void;
  readonly onOpenHelp: () => void;
  readonly alertCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onCloseMobile,
  onOpenNotifications,
  onOpenHelp,
  alertCount = 4,
}) => {
  return (
    <>
      {mobileOpen && (
        <div
          id="mobile-sidebar-backdrop"
          onClick={onCloseMobile}
          className="fixed inset-0 bg-light-scrim/30 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed lg:sticky lg:top-0 inset-y-0 left-0 z-50 w-72 shrink-0 sidebar-glass-wash backdrop-blur-2xl border-r border-light-outline-variant/40 flex flex-col justify-between p-4 transition-transform duration-surface-enter min-h-screen lg:h-screen overflow-y-auto ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-6">
          {/* Brand */}
          <div className="flex items-center justify-between px-2 pt-1">
            <Link to="/dashboard" onClick={onCloseMobile} className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-DEFAULT bg-gradient-to-br from-light-primary to-light-secondary text-light-on-primary flex items-center justify-center shadow-sm">
                <MaterialIcon name="medical_services" className="text-[20px]" />
              </div>
              <div className="flex flex-col">
                <span className="font-title text-title-md text-light-on-surface leading-tight">
                  MediStock AI
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Healthcare Supply Intelligence
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="lg:hidden w-8 h-8 rounded-full hover:bg-light-surface-container inline-flex items-center justify-center text-light-on-surface-variant ms-btn-icon"
            >
              <MaterialIcon name="close" className="text-[20px]" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary" className="flex flex-col gap-1">
            {PRIMARY_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  isActive
                    ? 'flex items-center gap-3 px-3.5 py-2.5 rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm border border-light-outline-variant/40 ms-nav-pill'
                    : 'flex items-center gap-3 px-3.5 py-2.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-lowest/60 hover:text-light-on-surface ms-nav-pill'
                }
              >
                {({ isActive }) => (
                  <>
                    <MaterialIcon
                      name={item.icon}
                      filled={isActive}
                      className={`text-[20px] ${isActive ? 'text-light-primary' : ''}`}
                    />
                    <span className={`font-label text-label-lg ${isActive ? 'font-semibold' : ''}`}>
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Navigation & Profile */}
        <div className="flex flex-col gap-3 pt-4 border-t border-light-outline-variant/40">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenNotifications();
              }}
              className="flex items-center justify-between px-3.5 py-2 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-lowest/60 hover:text-light-on-surface ms-nav-pill w-full text-left"
            >
              <span className="flex items-center gap-3">
                <MaterialIcon name="notifications" className="text-[20px]" />
                <span className="font-label text-label-lg">Notifications</span>
              </span>
              {alertCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-light-error text-light-on-error tabular-nums">
                  <span className="font-label text-label-sm">{alertCount}</span>
                </span>
              )}
            </button>

            <NavLink
              to="/settings"
              onClick={onCloseMobile}
              className={({ isActive }) =>
                isActive
                  ? 'flex items-center gap-3 px-3.5 py-2 rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm border border-light-outline-variant/40 ms-nav-pill'
                  : 'flex items-center gap-3 px-3.5 py-2 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-lowest/60 hover:text-light-on-surface ms-nav-pill'
              }
            >
              {({ isActive }) => (
                <>
                  <MaterialIcon
                    name="settings"
                    filled={isActive}
                    className={`text-[20px] ${isActive ? 'text-light-primary' : ''}`}
                  />
                  <span className={`font-label text-label-lg ${isActive ? 'font-semibold' : ''}`}>
                    Settings
                  </span>
                </>
              )}
            </NavLink>

            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenHelp();
              }}
              className="flex items-center gap-3 px-3.5 py-2 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-lowest/60 hover:text-light-on-surface ms-nav-pill w-full text-left"
            >
              <MaterialIcon name="help" className="text-[20px]" />
              <span className="font-label text-label-lg">Help &amp; Support</span>
            </button>
          </div>

          <div className="flex items-center gap-2 p-2.5 rounded-md bg-light-surface-container-lowest/70 border border-light-outline-variant/40">
            <Link
              to="/settings"
              onClick={onCloseMobile}
              className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-85 transition-opacity"
            >
              <img
                src="/assets/avatar_elena.jpg"
                alt="Dr. Elena Vance"
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-light-on-surface truncate">
                  Dr. Elena Vance
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  Supply Chain Director
                </span>
              </div>
            </Link>
            <button
              type="button"
              aria-label="Sign out"
              title="Sign out"
              onClick={() => {
                onCloseMobile();
                apiClient.logout();
              }}
              className="w-8 h-8 rounded-full hover:bg-light-error-container/60 text-light-on-surface-variant hover:text-light-error inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <MaterialIcon name="logout" className="text-[18px]" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
