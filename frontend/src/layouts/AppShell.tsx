import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { MaterialIcon } from '../components/MaterialIcon';
import { HelpSupportModal } from '../components/ui/HelpSupportModal';
import { FloatingChatbot } from '../components/ui/FloatingChatbot';
import { useAppState } from '../hooks/useAppState';

export interface AppShellProps {
  readonly headerContent: (openMobileSidebar: () => void, openNotifications: () => void, openHelp: () => void) => React.ReactNode;
  readonly children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ headerContent, children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { alertCount, alerts, dismissAlerts, apiOffline } = useAppState();
  const [mobileOpen, setMobileOpen] = useState(false);
  const notificationsRef = useRef<HTMLDialogElement>(null);
  const helpRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openNotifications = () => notificationsRef.current?.showModal();
  const openHelp = () => helpRef.current?.showModal();

  return (
    <>
      <div className="w-full min-h-screen flex flex-col lg:flex-row bg-light-surface">
        <Sidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onOpenNotifications={openNotifications}
          onOpenHelp={openHelp}
          alertCount={alertCount}
        />

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="relative z-30 px-5 lg:px-8 py-4 border-b border-light-outline-variant/40 flex flex-wrap items-center justify-between gap-4 bg-light-surface-container-lowest/90 backdrop-blur-md">
            {headerContent(() => setMobileOpen(true), openNotifications, openHelp)}
          </header>

          {apiOffline && (
            <div
              role="status"
              aria-live="polite"
              className="mx-5 lg:mx-8 mt-4 px-4 py-2.5 rounded-DEFAULT bg-warning-container/85 border border-warning/40 text-on-warning-container text-body-sm flex items-center gap-2.5"
            >
              <MaterialIcon name="cloud_off" className="text-[18px] shrink-0" />
              <span>
                <strong>Backend API Offline:</strong> Displaying cached/demo data. Live mutations are unavailable until the server reconnects.
              </span>
            </div>
          )}

          <main key={pathname} className="relative z-10 flex-1 p-5 lg:p-8 flex flex-col gap-6 ms-fade-up">
            {children}
          </main>
        </div>
      </div>

      {/* Notifications Drawer */}
      <dialog
        ref={notificationsRef}
        id="notifications-drawer"
        aria-labelledby="notif-title"
        className="ml-auto mr-0 my-0 min-h-screen w-full max-w-md rounded-l-xl bg-light-surface-container-lowest/95 backdrop-blur-xl p-6 border-l border-light-outline-variant/60 shadow-2xl backdrop:bg-light-scrim/30"
      >
        <header className="flex items-center justify-between mb-6">
          <h2 id="notif-title" className="font-title text-title-lg text-light-on-surface">
            Supply Alerts &amp; Notifications
          </h2>
          <div className="flex items-center gap-2">
            {alertCount > 0 && (
              <button
                type="button"
                onClick={dismissAlerts}
                className="px-2.5 py-1 rounded-full bg-light-surface-container hover:bg-light-primary-container text-label-sm font-medium text-light-on-surface-variant hover:text-light-on-primary-container transition-colors"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={() => notificationsRef.current?.close()}
              aria-label="Close notifications"
              className="w-8 h-8 rounded-full hover:bg-light-surface-container inline-flex items-center justify-center text-light-on-surface-variant"
            >
              <MaterialIcon name="close" className="text-[20px]" />
            </button>
          </div>
        </header>
        <div className="flex flex-col gap-3">
          {alerts.length === 0 ? (
            <div className="p-6 rounded-md bg-light-surface-container/60 border border-light-outline-variant/40 text-center">
              <p className="font-label text-label-md text-light-on-surface-variant">
                All notifications read
              </p>
            </div>
          ) : (
            alerts.map((alert) => {
              const targetRoute =
                alert.category === 'expiry'
                  ? '/expiry-intelligence'
                  : alert.category === 'redistribution'
                    ? '/smart-redistribution'
                    : '/stockout-predictions';
              const toneClass =
                alert.severity === 'Critical'
                  ? 'bg-light-error-container/50 border-light-error/20 hover:bg-light-error-container/75'
                  : alert.severity === 'Warning'
                    ? 'bg-warning-container/60 border-warning/20 hover:bg-warning-container/85'
                    : 'bg-light-primary-container/50 border-light-primary/20 hover:bg-light-primary-container/75';
              const titleClass =
                alert.severity === 'Critical'
                  ? 'text-light-on-error-container'
                  : alert.severity === 'Warning'
                    ? 'text-on-warning-container'
                    : 'text-light-on-primary-container';
              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => {
                    notificationsRef.current?.close();
                    navigate(targetRoute);
                  }}
                  className={`text-left p-4 rounded-md border transition-colors ms-card-interactive ${toneClass}`}
                >
                  <p className={`font-label text-label-md ${titleClass}`}>{alert.title}</p>
                  <p className="font-body text-body-md text-light-on-surface mt-1">{alert.message}</p>
                </button>
              );
            })
          )}
        </div>
      </dialog>

      {/* Interactive Help & Support Modal */}
      <HelpSupportModal dialogRef={helpRef} />

      {/* Floating MediStock AI Assistant */}
      <FloatingChatbot />
    </>
  );
};
