import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { RegionalSupplyTopology } from '../components/charts/RegionalSupplyTopology';
import { PillSelect, SelectOption } from '../components/ui/PillSelect';
import { Toast } from '../components/ui/Toast';

const REGION_OPTIONS: readonly SelectOption[] = [
  { value: 'All Regions', label: 'All Regions' },
  { value: 'Northeast', label: 'Northeast' },
  { value: 'Midwest', label: 'Midwest' },
  { value: 'West', label: 'West' },
  { value: 'South', label: 'South' },
];
import { useToast } from '../hooks/useToast';

interface FacilityItem {
  readonly id: string;
  readonly name: string;
  readonly filterKey: string;
  readonly type: string;
  readonly region: string;
  readonly location: string;
  readonly badgeText: string;
  readonly badgeStyle: 'error' | 'success' | 'warning';
  readonly medicines: number;
  readonly health: number;
  readonly surplus: number;
}

const INITIAL_FACILITIES: readonly FacilityItem[] = [
  {
    id: 'metro',
    name: 'Metro General Hospital',
    filterKey: 'Metro General',
    type: 'Acute Hospital',
    region: 'Metro Core',
    location: 'Downtown Medical District',
    badgeText: '3 Shortages',
    badgeStyle: 'error',
    medicines: 64,
    health: 64,
    surplus: 4,
  },
  {
    id: 'stjude',
    name: 'St. Jude Regional Medical',
    filterKey: 'St. Jude Regional',
    type: 'Regional Hub',
    region: 'Metro Core',
    location: 'Westside Corridor',
    badgeText: 'Healthy',
    badgeStyle: 'success',
    medicines: 78,
    health: 94,
    surplus: 18,
  },
  {
    id: 'mercy',
    name: 'Mercy Valley Clinic',
    filterKey: 'Mercy Valley',
    type: 'Community Clinic',
    region: 'Northern District',
    location: 'South Valley Zone',
    badgeText: '2 Expiring',
    badgeStyle: 'warning',
    medicines: 42,
    health: 79,
    surplus: 11,
  },
  {
    id: 'northside',
    name: 'Northside Pharmacy Hub',
    filterKey: 'Northside Hub',
    type: 'Pharmacy Depot',
    region: 'Northern District',
    location: 'Northern Logistics Park',
    badgeText: 'Donor Hub',
    badgeStyle: 'success',
    medicines: 88,
    health: 98,
    surplus: 26,
  },
];

export const HealthcareNetwork: React.FC = () => {
  const [facilities, setFacilities] = useState<FacilityItem[]>([...INITIAL_FACILITIES]);
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [facName, setFacName] = useState('Riverview Community Clinic');
  const [facType, setFacType] = useState('Acute Hospital');
  const [facLocation, setFacLocation] = useState('Eastside Health Corridor');
  const [formError, setFormError] = useState<string | null>(null);

  const facilityModalRef = useRef<HTMLDialogElement>(null);
  const { toastMsg, showToast } = useToast();

  const q = searchQuery.trim().toLowerCase();
  const filteredFacilities = facilities.filter((f) => {
    const matchRegion = regionFilter === 'All Regions' || f.region === regionFilter;
    const matchQ =
      !q ||
      f.name.toLowerCase().includes(q) ||
      f.location.toLowerCase().includes(q) ||
      f.type.toLowerCase().includes(q);
    return matchRegion && matchQ;
  });

  const openAddModal = () => {
    setEditingId(null);
    setFacName('Riverview Community Clinic');
    setFacType('Community Clinic');
    setFacLocation('Eastside Health Corridor');
    setFormError(null);
    facilityModalRef.current?.showModal();
  };

  const openEditModal = (fac: FacilityItem) => {
    setEditingId(fac.id);
    setFacName(fac.name);
    setFacType(fac.type);
    setFacLocation(fac.location);
    setFormError(null);
    facilityModalRef.current?.showModal();
  };

  const handleSaveFacility = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = facName.trim();
    const trimmedLoc = facLocation.trim();
    if (!trimmedName || !trimmedLoc) {
      setFormError('Facility Name and Location are required.');
      return;
    }

    if (editingId) {
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === editingId ? { ...f, name: trimmedName, type: facType, location: trimmedLoc } : f
        )
      );
      showToast(`Updated ${trimmedName}`);
    } else {
      const nextFac: FacilityItem = {
        id: `fac-${Date.now()}`,
        name: trimmedName,
        filterKey: trimmedName,
        type: facType,
        region: regionFilter === 'All Regions (24)' ? 'Metro Core' : regionFilter,
        location: trimmedLoc,
        badgeText: 'Healthy',
        badgeStyle: 'success',
        medicines: 36,
        health: 96,
        surplus: 8,
      };
      setFacilities((prev) => [...prev, nextFac]);
      showToast(`Added ${trimmedName} to network`);
    }
    facilityModalRef.current?.close();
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
              className="lg:hidden w-10 h-10 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 inline-flex items-center justify-center text-light-on-surface ms-btn-icon"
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
                placeholder="Search facilities or locations..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-primary"
              />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <PillSelect
              ariaLabel="Region"
              value={regionFilter}
              options={REGION_OPTIONS}
              onChange={setRegionFilter}
              align="right"
            />
            <Link
              to="/settings"
              className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50"
            >
              <img src="/assets/avatar_elena.jpg" alt="Dr. Elena Vance" className="w-7 h-7 rounded-full object-cover" />
              <span className="font-label text-label-md text-light-on-surface">Elena V.</span>
            </Link>
          </div>
        </>
      )}
    >
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Healthcare Network</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            24 connected hospitals, clinics, and regional hubs sharing real-time supply visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary shadow-sm hover:opacity-90 ms-btn"
        >
          <MaterialIcon name="add_business" className="text-[18px]" />
          <span className="font-label text-label-lg">Add Facility</span>
        </button>
      </div>

      {/* Network Map Visualization + Comparison */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <RegionalSupplyTopology />

        <article className="lg:col-span-5 bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-4 ms-card">
          <header>
            <h2 className="font-title text-title-lg text-light-on-surface">Facility Health Comparison</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Stock readiness score across primary nodes
            </p>
          </header>
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-body-md font-medium">Northside Pharmacy Hub</span>
                <span className="text-label-md text-success tabular-nums">98%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                <div className="h-full w-[98%] rounded-full bg-success" />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-body-md font-medium">St. Jude Regional Medical</span>
                <span className="text-label-md text-success tabular-nums">94%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                <div className="h-full w-[94%] rounded-full bg-light-primary" />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-body-md font-medium">Mercy Valley Clinic</span>
                <span className="text-label-md text-warning tabular-nums">79%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                <div className="h-full w-[79%] rounded-full bg-warning" />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-body-md font-medium">Metro General Hospital</span>
                <span className="text-label-md text-light-error tabular-nums">64%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                <div className="h-full w-[64%] rounded-full bg-light-error" />
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Facility Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {filteredFacilities.map((fac) => (
          <article
            key={fac.id}
            className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-4 ms-card"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`font-label text-label-md px-2.5 py-0.5 rounded-full ${
                    fac.badgeStyle === 'error'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : fac.badgeStyle === 'warning'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-success-container text-on-success-container'
                  }`}
                >
                  {fac.badgeText}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">{fac.type}</span>
              </div>
              <h3 className="font-title text-title-lg text-light-on-surface">{fac.name}</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">{fac.location}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-light-outline-variant/40 text-center">
              <div>
                <p className="text-title-md tabular-nums">{fac.medicines}</p>
                <p className="text-label-sm text-light-on-surface-variant">Medicines</p>
              </div>
              <div>
                <p
                  className={`text-title-md tabular-nums ${
                    fac.health < 70
                      ? 'text-light-error'
                      : fac.health < 85
                        ? 'text-warning'
                        : 'text-success'
                  }`}
                >
                  {fac.health}%
                </p>
                <p className="text-label-sm text-light-on-surface-variant">Health</p>
              </div>
              <div>
                <p className="text-title-md text-light-primary tabular-nums">
                  {String(fac.surplus).padStart(2, '0')}
                </p>
                <p className="text-label-sm text-light-on-surface-variant">Surplus</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to={`/inventory?facility=${encodeURIComponent(fac.filterKey)}`}
                className="flex-1 text-center py-2 rounded-full bg-light-primary text-light-on-primary text-label-md ms-btn"
              >
                View Facility
              </Link>
              <button
                type="button"
                onClick={() => openEditModal(fac)}
                className="px-3.5 py-2 rounded-full border border-light-outline-variant text-label-md ms-btn"
              >
                Edit
              </button>
            </div>
          </article>
        ))}
      </section>

      {/* Add/Edit Facility Modal */}
      <dialog
        ref={facilityModalRef}
        id="add-facility-modal"
        className="rounded-xl bg-light-surface-container-lowest/95 backdrop-blur-xl p-6 max-w-md w-full border border-light-outline-variant/60 shadow-2xl backdrop:bg-light-scrim/40"
      >
        <header className="flex items-center justify-between mb-4">
          <h2 className="font-title text-title-lg text-light-on-surface">Facility Details</h2>
          <button
            type="button"
            onClick={() => facilityModalRef.current?.close()}
            className="w-8 h-8 rounded-full hover:bg-light-surface-container inline-flex items-center justify-center"
          >
            <MaterialIcon name="close" className="text-[20px]" />
          </button>
        </header>

        {formError && (
          <div role="alert" className="mb-3 p-2.5 rounded-md bg-light-error-container text-light-on-error-container text-body-sm">
            {formError}
          </div>
        )}

        <form onSubmit={handleSaveFacility} className="flex flex-col gap-3">
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Facility Name</label>
            <input
              type="text"
              required
              value={facName}
              onChange={(e) => setFacName(e.target.value)}
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Facility Type</label>
            <PillSelect
              ariaLabel="Facility Type"
              value={facType}
              options={[
                { value: 'Acute Hospital', label: 'Acute Hospital' },
                { value: 'Regional Hub', label: 'Regional Hub' },
                { value: 'Community Clinic', label: 'Community Clinic' },
                { value: 'Pharmacy Depot', label: 'Pharmacy Depot' },
              ]}
              onChange={setFacType}
              variant="field"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Location</label>
            <input
              type="text"
              required
              value={facLocation}
              onChange={(e) => setFacLocation(e.target.value)}
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md"
            />
          </div>
          <footer className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => facilityModalRef.current?.close()}
              className="px-4 py-2 rounded-full border border-light-outline-variant text-label-lg"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary text-label-lg">
              Save Facility
            </button>
          </footer>
        </form>
      </dialog>

      <Toast message={toastMsg} />
    </AppShell>
  );
};
