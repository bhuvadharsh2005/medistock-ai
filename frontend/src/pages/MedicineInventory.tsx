import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { Toast } from '../components/ui/Toast';
import { PillSelect, SelectOption } from '../components/ui/PillSelect';
import { useToast } from '../hooks/useToast';

const INV_FACILITY_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Facilities' },
  { value: 'Metro General', label: 'Metro General' },
  { value: 'St. Jude Regional', label: 'St. Jude Regional' },
  { value: 'Mercy Valley', label: 'Mercy Valley' },
  { value: 'Northside Hub', label: 'Northside Hub' },
  { value: 'Riverview Clinic', label: 'Riverview Clinic' },
];

const INV_CATEGORY_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Categories' },
  { value: 'Endocrinology', label: 'Endocrinology' },
  { value: 'Antibiotics', label: 'Antibiotics' },
  { value: 'Emergency', label: 'Emergency' },
  { value: 'Cardiovascular', label: 'Cardiovascular' },
];

const INV_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Stock Statuses' },
  { value: 'Healthy', label: 'Healthy' },
  { value: 'Low Stock', label: 'Low Stock' },
  { value: 'Critical', label: 'Critical' },
  { value: 'Near Expiry', label: 'Near Expiry' },
];

const INV_DATE_OPTIONS: readonly SelectOption[] = [
  { value: 'Dec 07, 2026', label: 'Dec 07, 2026' },
  { value: 'Last 7 Days', label: 'Last 7 Days' },
];
import { downloadCsv } from '../utils/exportCsv';
import { INITIAL_INVENTORY, InventoryBatch, InventoryStatus } from '../data/mockData';
import { apiClient, type BackendBatch } from '../services/api';

function toInventoryBatch(b: BackendBatch): InventoryBatch {
  return {
    id: b.sku,
    name: b.name,
    category: b.category,
    facility: b.facility,
    batch: b.batch,
    qty: b.qty,
    daily: b.daily,
    expiry: b.expiry,
    status: b.status,
    supplier: b.supplier,
    lead: b.lead,
  };
}

function badgeHtml(status: InventoryStatus) {
  if (status === 'Healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container text-label-md whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
        Healthy
      </span>
    );
  }
  if (status === 'Near Expiry' || status === 'Low Stock') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container text-label-md whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" />
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container text-label-md whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-light-error shrink-0" />
      {status}
    </span>
  );
}

export const MedicineInventory: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [inventory, setInventory] = useState<InventoryBatch[]>([...INITIAL_INVENTORY]);
  const [batchIdMap, setBatchIdMap] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [facilityFilter, setFacilityFilter] = useState(() => searchParams.get('facility') || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateScope, setDateScope] = useState('Dec 07, 2026');

  const [selectedItem, setSelectedItem] = useState<{ item: InventoryBatch; index: number } | null>(null);
  const [pendingDeleteIdx, setPendingDeleteIdx] = useState<number | null>(null);
  const { toastMsg, showToast } = useToast();

  // Add Medicine form state + validation
  const [formName, setFormName] = useState('');
  const [formId, setFormId] = useState('');
  const [formCategory, setFormCategory] = useState('Endocrinology');
  const [formFacility, setFormFacility] = useState('Metro General');
  const [formBatch, setFormBatch] = useState('');
  const [formQty, setFormQty] = useState(350);
  const [formDaily, setFormDaily] = useState(25);
  const [formExpiry, setFormExpiry] = useState('2027-06-15');
  const [formSupplier, setFormSupplier] = useState('MedCore Pharma');
  const [formLead, setFormLead] = useState(5);
  const [formError, setFormError] = useState<string | null>(null);

  const addModalRef = useRef<HTMLDialogElement>(null);
  const detailDrawerRef = useRef<HTMLDialogElement>(null);
  const deleteModalRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const facParam = searchParams.get('facility');
    if (facParam) {
      setFacilityFilter(facParam);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    apiClient
      .getBatches()
      .then((rows) => {
        if (!active || rows.length === 0) return;
        const map: Record<string, number> = {};
        rows.forEach((r) => {
          map[r.batch] = r.id;
        });
        setBatchIdMap(map);
        setInventory(rows.map(toInventoryBatch));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = inventory.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchQ =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.batch.toLowerCase().includes(q);
    const matchC = categoryFilter === 'all' || item.category === categoryFilter;
    const matchF = facilityFilter === 'all' || item.facility === facilityFilter;
    const matchS = statusFilter === 'all' || item.status === statusFilter;
    return matchQ && matchC && matchF && matchS;
  });

  const handleQuickRestock = async (idx: number) => {
    const target = inventory[idx];
    const backendId = batchIdMap[target.batch];
    if (backendId) {
      try {
        const updated = await apiClient.restockBatch(backendId, 100);
        setInventory((prev) => prev.map((item, i) => (i === idx ? toInventoryBatch(updated) : item)));
        showToast(`Updated ${target.name} (+100 units)`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : `Failed to restock ${target.name}`);
      }
      return;
    }
    setInventory((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const nextQty = item.qty + 100;
        const nextStatus: InventoryStatus =
          nextQty / item.daily > 10 && item.status !== 'Near Expiry' ? 'Healthy' : item.status;
        return { ...item, qty: nextQty, status: nextStatus };
      })
    );
    showToast(`Updated ${target.name} (+100 units)`);
  };

  const openDetail = (idx: number) => {
    setSelectedItem({ item: inventory[idx], index: idx });
    detailDrawerRef.current?.showModal();
  };

  const askDelete = (idx: number) => {
    setPendingDeleteIdx(idx);
    deleteModalRef.current?.showModal();
  };

  const confirmDelete = async () => {
    if (pendingDeleteIdx === null) return;
    const removed = inventory[pendingDeleteIdx];
    const backendId = batchIdMap[removed.batch];
    if (backendId) {
      try {
        await apiClient.voidBatch(backendId);
      } catch (err) {
        setPendingDeleteIdx(null);
        deleteModalRef.current?.close();
        showToast(err instanceof Error ? err.message : `Failed to delete ${removed.batch}`);
        return;
      }
    }
    setInventory((prev) => prev.filter((_, i) => i !== pendingDeleteIdx));
    setPendingDeleteIdx(null);
    deleteModalRef.current?.close();
    showToast(`Deleted ${removed.batch}`);
  };

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formName.trim();
    const trimmedId = formId.trim().toUpperCase();
    const trimmedBatch = formBatch.trim().toUpperCase();

    if (!trimmedName || !trimmedId || !trimmedBatch) {
      setFormError('Medicine Name, ID, and Batch Number are required.');
      return;
    }
    if (inventory.some((b) => b.batch.toUpperCase() === trimmedBatch)) {
      setFormError(`Batch number ${trimmedBatch} already exists in inventory.`);
      return;
    }
    if (formQty <= 0 || formDaily <= 0 || formLead <= 0) {
      setFormError('Quantity, daily consumption, and lead time must be greater than zero.');
      return;
    }

    setFormError(null);
    try {
      const created = await apiClient.createBatch({
        sku: trimmedId,
        name: trimmedName,
        category: formCategory,
        facility: formFacility,
        batch: trimmedBatch,
        qty: formQty,
        daily: formDaily,
        expiry: formExpiry,
        supplier: formSupplier.trim() || 'MedCore Pharma',
        lead: formLead,
      });
      setBatchIdMap((prev) => ({ ...prev, [created.batch]: created.id }));
      setInventory((prev) => [toInventoryBatch(created), ...prev]);
      addModalRef.current?.close();
      setFormName('');
      setFormId('');
      setFormBatch('');
      showToast('New medicine batch added');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create medicine batch';
      setFormError(msg);
      showToast(msg);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      'medistock_inventory.csv',
      ['ID', 'Medicine Name', 'Category', 'Facility', 'Batch', 'Available Qty', 'Daily Use', 'Expiry Date', 'Status'],
      filtered.map((item) => [
        item.id,
        item.name,
        item.category,
        item.facility,
        item.batch,
        item.qty,
        item.daily,
        item.expiry,
        item.status,
      ])
    );
    showToast(`Exported ${filtered.length} batch records to CSV`);
  };

  return (
    <AppShell
      headerContent={(openMobileSidebar, openNotifications) => (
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
                id="inv-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medicine name, ID, or batch..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PillSelect
              id="top-facility"
              ariaLabel="Select facility"
              value={facilityFilter}
              options={INV_FACILITY_OPTIONS}
              onChange={setFacilityFilter}
              align="right"
            />
            <PillSelect
              ariaLabel="Date"
              value={dateScope}
              options={INV_DATE_OPTIONS}
              onChange={setDateScope}
              align="right"
            />
            <button
              type="button"
              onClick={openNotifications}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest/90 text-light-on-surface border border-light-outline-variant/50 hover:bg-light-surface-container ms-btn-icon"
            >
              <MaterialIcon name="notifications" className="text-[20px]" />
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-light-error" />
            </button>
            <Link
              to="/settings"
              className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 ms-btn"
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
          <h1 className="font-headline text-headline-lg text-light-on-surface">Medicine Inventory</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Monitor medicine availability and batch-level inventory across facilities.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-lowest/90 text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container ms-btn"
          >
            <MaterialIcon name="download" className="text-[18px]" />
            <span className="font-label text-label-lg">Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              addModalRef.current?.showModal();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary shadow-sm hover:opacity-90 ms-btn"
          >
            <MaterialIcon name="add" className="text-[18px]" />
            <span className="font-label text-label-lg">Add Medicine</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <section className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-4 border border-light-outline-variant/50 shadow-sm flex flex-wrap items-center gap-3">
        <PillSelect
          id="filter-category"
          ariaLabel="Filter by category"
          value={categoryFilter}
          options={INV_CATEGORY_OPTIONS}
          onChange={setCategoryFilter}
        />
        <PillSelect
          id="filter-facility"
          ariaLabel="Filter by facility"
          value={facilityFilter}
          options={INV_FACILITY_OPTIONS}
          onChange={setFacilityFilter}
        />
        <PillSelect
          id="filter-status"
          ariaLabel="Filter by stock status"
          value={statusFilter}
          options={INV_STATUS_OPTIONS}
          onChange={setStatusFilter}
        />
        <span
          id="inventory-count"
          className="font-label text-label-md text-light-on-surface-variant ml-auto tabular-nums"
        >
          Showing {filtered.length} of {inventory.length} batches
        </span>
      </section>

      {/* Inventory Table */}
      <section className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg border border-light-outline-variant/50 shadow-sm overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/60">
                <th scope="col" className="py-3.5 pl-3 pr-1.5 font-label text-label-md text-light-on-surface-variant">Medicine Name</th>
                <th scope="col" className="py-3.5 px-1.5 font-label text-label-md text-light-on-surface-variant">ID</th>
                <th scope="col" className="py-3.5 px-1.5 font-label text-label-md text-light-on-surface-variant">Category</th>
                <th scope="col" className="py-3.5 px-1.5 font-label text-label-md text-light-on-surface-variant">Facility</th>
                <th scope="col" className="py-3.5 pl-1.5 pr-3 font-label text-label-md text-light-on-surface-variant">Batch</th>
                <th scope="col" className="py-3.5 pl-3 pr-2 text-right font-label text-label-md text-light-on-surface-variant">Available Qty</th>
                <th scope="col" className="py-3.5 pl-2 pr-1.5 font-label text-label-md text-light-on-surface-variant">Daily Use</th>
                <th scope="col" className="py-3.5 px-1.5 font-label text-label-md text-light-on-surface-variant">Expiry Date</th>
                <th scope="col" className="py-3.5 px-1.5 font-label text-label-md text-light-on-surface-variant">Status</th>
                <th scope="col" className="py-3.5 pl-1.5 pr-3 text-right font-label text-label-md text-light-on-surface-variant">Actions</th>
              </tr>
            </thead>
            <tbody id="inventory-tbody" className="divide-y divide-light-outline-variant/40">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-body-md text-light-on-surface-variant">
                    No inventory batches match your search or filter selection.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const idx = inventory.indexOf(item);
                  return (
                    <tr
                      key={`${item.id}-${item.batch}`}
                      className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change"
                    >
                      <td
                        onClick={() => openDetail(idx)}
                        className="py-3.5 pl-3 pr-1.5 font-medium text-body-sm text-light-on-surface cursor-pointer"
                      >
                        {item.name}
                      </td>
                      <td className="py-3.5 px-1.5 font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                        {item.id}
                      </td>
                      <td className="py-3.5 px-1.5 text-body-sm text-light-on-surface-variant">{item.category}</td>
                      <td className="py-3.5 px-1.5 text-body-sm text-light-on-surface">{item.facility}</td>
                      <td className="py-3.5 pl-1.5 pr-3 font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                        {item.batch}
                      </td>
                      <td className="py-3.5 pl-3 pr-2 text-right text-body-sm tabular-nums font-medium text-light-on-surface">
                        {item.qty.toLocaleString()}
                      </td>
                      <td className="py-3.5 pl-2 pr-1.5 text-body-sm tabular-nums text-light-on-surface-variant whitespace-nowrap">
                        {item.daily}/day
                      </td>
                      <td className="py-3.5 px-1.5 text-body-sm tabular-nums text-light-on-surface-variant whitespace-nowrap">
                        {item.expiry}
                      </td>
                      <td className="py-3.5 px-1.5 whitespace-nowrap">{badgeHtml(item.status)}</td>
                      <td className="py-3.5 pl-1.5 pr-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDetail(idx)}
                          aria-label="View details"
                          className="p-1 rounded-full hover:bg-light-surface-container text-light-on-surface-variant hover:text-light-primary ms-btn-icon"
                        >
                          <MaterialIcon name="visibility" className="text-[18px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickRestock(idx)}
                          aria-label="Update stock"
                          className="p-1 rounded-full hover:bg-light-surface-container text-light-on-surface-variant hover:text-light-primary ms-btn-icon"
                        >
                          <MaterialIcon name="edit" className="text-[18px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => askDelete(idx)}
                          aria-label="Delete record"
                          className="p-1 rounded-full hover:bg-light-error-container text-light-on-surface-variant hover:text-light-error ms-btn-icon"
                        >
                          <MaterialIcon name="delete" className="text-[18px]" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Medicine Modal */}
      <dialog
        ref={addModalRef}
        id="add-medicine-modal"
        aria-labelledby="add-med-title"
        className="rounded-xl bg-light-surface-container-lowest/95 backdrop-blur-xl p-6 max-w-2xl w-full border border-light-outline-variant/60 shadow-2xl backdrop:bg-light-scrim/40"
      >
        <header className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id="add-med-title" className="font-title text-title-lg text-light-on-surface">
              Add Medicine Batch
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Register new batch inventory for AI shortage and expiry tracking.
            </p>
          </div>
          <button
            type="button"
            onClick={() => addModalRef.current?.close()}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full hover:bg-light-surface-container inline-flex items-center justify-center text-light-on-surface-variant"
          >
            <MaterialIcon name="close" className="text-[20px]" />
          </button>
        </header>

        {formError && (
          <div role="alert" className="mb-4 p-3 rounded-md bg-light-error-container text-light-on-error-container text-body-sm">
            {formError}
          </div>
        )}

        <form onSubmit={handleAddMedicine} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Medicine Name</label>
            <input
              required
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g., Metformin 500mg"
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md focus:border-light-primary focus:ring-light-primary"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Medicine ID</label>
            <input
              required
              type="text"
              value={formId}
              onChange={(e) => setFormId(e.target.value)}
              placeholder="MED-409"
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md font-mono focus:border-light-primary focus:ring-light-primary"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Category</label>
            <PillSelect
              ariaLabel="Medicine Category"
              value={formCategory}
              options={INV_CATEGORY_OPTIONS.filter((o) => o.value !== 'all')}
              onChange={setFormCategory}
              variant="field"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Facility</label>
            <PillSelect
              ariaLabel="Medicine Facility"
              value={formFacility}
              options={INV_FACILITY_OPTIONS.filter((o) => o.value !== 'all')}
              onChange={setFormFacility}
              variant="field"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Batch Number</label>
            <input
              required
              type="text"
              value={formBatch}
              onChange={(e) => setFormBatch(e.target.value)}
              placeholder="B-2026-990"
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md font-mono focus:border-light-primary focus:ring-light-primary"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Quantity (units)</label>
            <input
              required
              type="number"
              min={1}
              value={formQty}
              onChange={(e) => setFormQty(Number(e.target.value))}
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md tabular-nums focus:border-light-primary focus:ring-light-primary"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Daily Consumption</label>
            <input
              required
              type="number"
              min={1}
              value={formDaily}
              onChange={(e) => setFormDaily(Number(e.target.value))}
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md tabular-nums focus:border-light-primary focus:ring-light-primary"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Expiry Date</label>
            <input
              required
              type="date"
              value={formExpiry}
              onChange={(e) => setFormExpiry(e.target.value)}
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md focus:border-light-primary focus:ring-light-primary"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Supplier</label>
            <input
              type="text"
              value={formSupplier}
              onChange={(e) => setFormSupplier(e.target.value)}
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md focus:border-light-primary focus:ring-light-primary"
            />
          </div>
          <div>
            <label className="block text-label-md text-light-on-surface-variant mb-1">Lead Time (days)</label>
            <input
              type="number"
              min={1}
              value={formLead}
              onChange={(e) => setFormLead(Number(e.target.value))}
              className="w-full rounded-DEFAULT border-light-outline-variant text-body-md tabular-nums focus:border-light-primary focus:ring-light-primary"
            />
          </div>
          <footer className="sm:col-span-2 flex items-center justify-end gap-3 pt-4 border-t border-light-outline-variant/40">
            <button
              type="button"
              onClick={() => addModalRef.current?.close()}
              className="px-4 py-2 rounded-full border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container"
            >
              <span className="font-label text-label-lg">Cancel</span>
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary hover:opacity-90"
            >
              <span className="font-label text-label-lg">Save Batch</span>
            </button>
          </footer>
        </form>
      </dialog>

      {/* Detail Drawer */}
      <dialog
        ref={detailDrawerRef}
        id="detail-drawer"
        aria-labelledby="drawer-med-name"
        className="ml-auto mr-0 my-0 min-h-screen w-full max-w-md rounded-l-xl bg-light-surface-container-lowest/95 backdrop-blur-xl p-6 border-l border-light-outline-variant/60 shadow-2xl backdrop:bg-light-scrim/30"
      >
        <header className="flex items-start justify-between mb-6">
          <div>
            <span className="font-mono text-mono-sm text-light-primary">
              {selectedItem ? `${selectedItem.item.id} · ${selectedItem.item.batch}` : 'MED-101'}
            </span>
            <h2 id="drawer-med-name" className="font-title text-title-lg text-light-on-surface mt-0.5">
              {selectedItem ? selectedItem.item.name : 'Medicine Details'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => detailDrawerRef.current?.close()}
            aria-label="Close drawer"
            className="w-8 h-8 rounded-full hover:bg-light-surface-container inline-flex items-center justify-center text-light-on-surface-variant"
          >
            <MaterialIcon name="close" className="text-[20px]" />
          </button>
        </header>
        {selectedItem && (
          <div className="flex flex-col gap-4">
            <div className="p-4 rounded-md bg-light-surface-container-low/70 border border-light-outline-variant/40 flex flex-col gap-2">
              <div className="flex justify-between">
                <span className="text-body-sm text-light-on-surface-variant">Facility</span>
                <span className="text-body-md font-medium">{selectedItem.item.facility}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-body-sm text-light-on-surface-variant">Available Stock</span>
                <span className="text-body-md font-medium tabular-nums">{selectedItem.item.qty} units</span>
              </div>
              <div className="flex justify-between">
                <span className="text-body-sm text-light-on-surface-variant">Daily Consumption</span>
                <span className="text-body-md font-medium tabular-nums">{selectedItem.item.daily} units/day</span>
              </div>
              <div className="flex justify-between">
                <span className="text-body-sm text-light-on-surface-variant">Projected Coverage</span>
                <span className="text-body-md font-medium tabular-nums">
                  {Math.floor(selectedItem.item.qty / selectedItem.item.daily)} days
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-body-sm text-light-on-surface-variant">Supplier &amp; Lead Time</span>
                <span className="text-body-md font-medium">
                  {selectedItem.item.supplier} ({selectedItem.item.lead}d)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-body-sm text-light-on-surface-variant">Expiry Date</span>
                <span className="text-body-md font-medium">{selectedItem.item.expiry}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                handleQuickRestock(selectedItem.index);
                detailDrawerRef.current?.close();
              }}
              className="w-full py-2.5 rounded-full bg-light-primary text-light-on-primary text-label-lg"
            >
              Add +100 Units Stock
            </button>
          </div>
        )}
      </dialog>

      {/* Delete Confirmation Modal */}
      <dialog
        ref={deleteModalRef}
        id="delete-modal"
        role="alertdialog"
        aria-labelledby="del-title"
        className="rounded-xl bg-light-surface-container-lowest/95 backdrop-blur-xl p-6 max-w-md w-full border border-light-outline-variant/60 shadow-2xl backdrop:bg-light-scrim/40"
      >
        <h2 id="del-title" className="font-title text-title-lg text-light-on-surface mb-2">
          Delete batch record?
        </h2>
        <p id="del-desc" className="font-body text-body-md text-light-on-surface-variant mb-6">
          {pendingDeleteIdx !== null && inventory[pendingDeleteIdx]
            ? `Remove ${inventory[pendingDeleteIdx].name} (${inventory[pendingDeleteIdx].batch}) from ${inventory[pendingDeleteIdx].facility}?`
            : 'This will remove the selected batch from facility inventory tracking.'}
        </p>
        <footer className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => deleteModalRef.current?.close()}
            className="px-4 py-2 rounded-full border border-light-outline-variant text-light-on-surface"
          >
            <span className="font-label text-label-lg">Cancel</span>
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            className="px-5 py-2 rounded-full bg-light-error text-light-on-error"
          >
            <span className="font-label text-label-lg">Delete Record</span>
          </button>
        </footer>
      </dialog>

      <Toast message={toastMsg} />
    </AppShell>
  );
};
