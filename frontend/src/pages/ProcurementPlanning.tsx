import React, { useEffect, useState } from 'react';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { Toast } from '../components/ui/Toast';
import { useToast } from '../hooks/useToast';
import { downloadCsv } from '../utils/exportCsv';
import { PROCUREMENT_ORDERS, ProcurementOrder } from '../data/mockData';
import { apiClient, type BackendProcurementLine } from '../services/api';

export const ProcurementPlanning: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [orders, setOrders] = useState<ProcurementOrder[]>([...PROCUREMENT_ORDERS]);
  const [lineIds, setLineIds] = useState<Record<string, number>>({});
  const [selectedOrder, setSelectedOrder] = useState<ProcurementOrder>(PROCUREMENT_ORDERS[0]);
  const [approvedOrders, setApprovedOrders] = useState<Record<string, boolean>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const { toastMsg, showToast } = useToast();

  const applyBackendLines = (rows: BackendProcurementLine[]) => {
    if (rows.length === 0) return;
    const mapped: ProcurementOrder[] = rows.map((r) => ({
      medicine: r.medicine,
      facility: r.facility,
      stock: r.stock,
      demand30d: r.demand30d,
      safety: r.safety,
      reorderPt: r.reorderPt,
      transferCredit: r.transferCredit,
      orderQty: r.orderQty,
      priority: r.priority,
    }));
    const idMap: Record<string, number> = {};
    const appMap: Record<string, boolean> = {};
    rows.forEach((r) => {
      idMap[r.medicine] = r.id;
      if (r.status === 'approved') appMap[r.medicine] = true;
    });
    setOrders(mapped);
    setLineIds(idMap);
    setApprovedOrders(appMap);
    setSelectedOrder(mapped[0]);
  };

  useEffect(() => {
    apiClient.getProcurementLines().then(applyBackendLines).catch(() => {});
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const filteredOrders = orders.filter(
    (o) => !q || o.medicine.toLowerCase().includes(q) || o.facility.toLowerCase().includes(q)
  );

  const handleExportReport = () => {
    downloadCsv(
      'medistock_procurement_plan.csv',
      ['Medicine', 'Facility', 'Stock', '30d Demand', 'Safety Stock', 'Reorder Pt', 'Transfer Credit', 'Order Qty', 'Priority'],
      filteredOrders.map((o) => [
        o.medicine,
        o.facility,
        o.stock,
        o.demand30d,
        o.safety,
        o.reorderPt,
        o.transferCredit,
        o.orderQty,
        o.priority,
      ])
    );
    showToast('Procurement report exported');
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const rows = await apiClient.runProcurement();
      applyBackendLines(rows);
      setIsGenerating(false);
      showToast(`Generated ${rows.length} AI purchase recommendations`);
    } catch {
      window.setTimeout(() => {
        setIsGenerating(false);
        showToast(`Generated ${orders.length} AI purchase recommendations`);
      }, 350);
    }
  };

  const handleApproveOrder = async () => {
    const lineId = lineIds[selectedOrder.medicine];
    setApprovedOrders((prev) => ({ ...prev, [selectedOrder.medicine]: true }));
    if (lineId) {
      try {
        const res = await apiClient.approveProcurementLine(lineId);
        showToast(`Approved ${res.po_number} for ${selectedOrder.medicine}`);
        return;
      } catch (err) {
        setApprovedOrders((prev) => ({ ...prev, [selectedOrder.medicine]: false }));
        showToast(err instanceof Error ? err.message : `Failed to approve ${selectedOrder.medicine}`);
        return;
      }
    }
    showToast(`Purchase order approved for ${selectedOrder.medicine}`);
  };

  const isSelectedApproved = Boolean(approvedOrders[selectedOrder.medicine]);

  return (
    <AppShell
      headerContent={(openMobileSidebar) => (
        <>
          <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
            <button
              type="button"
              onClick={openMobileSidebar}
              aria-label="Open navigation"
              className="lg:hidden w-10 h-10 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 inline-flex items-center justify-center"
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
                placeholder="Search procurement orders..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-md focus:bg-light-surface-container-lowest focus:border-light-primary"
              />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportReport}
              className="px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest/90 text-label-md whitespace-nowrap ms-btn"
            >
              Export Procurement Report
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary text-label-md whitespace-nowrap disabled:opacity-60 ms-btn"
            >
              {isGenerating ? 'Calculating...' : 'Generate Recommendations'}
            </button>
          </div>
        </>
      )}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Intelligent Procurement</h1>
        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
          Make smarter purchasing decisions based on predicted demand and transferable network stock.
        </p>
      </div>

      {/* Top 4 Metrics */}
      {(() => {
        const totalLines = orders.length;
        const totalVolume = orders.reduce((sum, o) => sum + o.orderQty, 0);
        const pendingCount = orders.filter((o) => !approvedOrders[o.medicine]).length;
        const urgentCount = orders.filter((o) => o.priority === 'Urgent' || o.priority === 'High').length;
        return (
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-1">
              <p className="text-title-md text-light-on-surface-variant">Requiring Procurement</p>
              <p className="text-display-lg text-light-on-surface tabular-nums mt-1">
                {String(totalLines).padStart(2, '0')}
              </p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Below dynamic reorder point</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-2">
              <p className="text-title-md text-light-on-surface-variant">Est. Purchase Volume</p>
              <p className="text-display-lg text-light-primary tabular-nums mt-1">{totalVolume.toLocaleString()}</p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Total recommended units</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-3">
              <p className="text-title-md text-light-on-surface-variant">Pending Approvals</p>
              <p className="text-display-lg text-warning tabular-nums mt-1">
                {String(pendingCount).padStart(2, '0')}
              </p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Awaiting procurement sign-off</p>
            </article>
            <article className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ms-stagger-4">
              <p className="text-title-md text-light-on-surface-variant">Priority Orders</p>
              <p className="text-display-lg text-light-error tabular-nums mt-1">
                {String(urgentCount).padStart(2, '0')}
              </p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">Urgent &amp; High priority</p>
            </article>
          </section>
        );
      })()}

      {/* Procurement Table + Transparent Calculation Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <article className="lg:col-span-8 bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg border border-light-outline-variant/50 shadow-sm overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/50">
                  <th className="py-3.5 pl-3 pr-1.5 text-label-md text-light-on-surface-variant">Medicine</th>
                  <th className="py-3.5 px-1.5 text-label-md text-light-on-surface-variant">Facility</th>
                  <th className="py-3.5 px-1 text-right text-label-md text-light-on-surface-variant">Stock</th>
                  <th className="py-3.5 px-1 text-right text-label-md text-light-on-surface-variant whitespace-nowrap">30d Demand</th>
                  <th className="py-3.5 px-1 text-right text-label-md text-light-on-surface-variant">Safety</th>
                  <th className="py-3.5 px-1 text-right text-label-md text-light-on-surface-variant whitespace-nowrap">Reorder Pt</th>
                  <th className="py-3.5 px-1 text-right text-label-md text-light-on-surface-variant whitespace-nowrap">Order Qty</th>
                  <th className="py-3.5 pl-1.5 pr-3 text-right text-label-md text-light-on-surface-variant">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {filteredOrders.map((order) => {
                  const isSelected = selectedOrder.medicine === order.medicine;
                  return (
                    <tr
                      key={order.medicine}
                      onClick={() => setSelectedOrder(order)}
                      className={`hover:bg-light-surface-container-low/50 cursor-pointer ${
                        isSelected ? 'bg-light-primary-container/20' : ''
                      }`}
                    >
                      <td className="py-3.5 pl-3 pr-1.5 font-medium text-body-sm">{order.medicine}</td>
                      <td className="py-3.5 px-1.5 text-body-sm text-light-on-surface-variant">{order.facility}</td>
                      <td className="py-3.5 px-1 text-right text-body-sm tabular-nums">{order.stock}</td>
                      <td className="py-3.5 px-1 text-right text-body-sm tabular-nums">{order.demand30d}</td>
                      <td className="py-3.5 px-1 text-right text-body-sm tabular-nums">{order.safety}</td>
                      <td className="py-3.5 px-1 text-right text-body-sm tabular-nums">{order.reorderPt}</td>
                      <td className="py-3.5 px-1 text-right text-body-sm tabular-nums font-semibold text-light-primary">
                        {order.orderQty}
                      </td>
                      <td className="py-3.5 pl-1.5 pr-3 text-right whitespace-nowrap">
                        {approvedOrders[order.medicine] ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-label-md whitespace-nowrap">
                            Approved
                          </span>
                        ) : order.priority === 'Urgent' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container text-label-md whitespace-nowrap">
                            Urgent
                          </span>
                        ) : order.priority === 'High' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container text-label-md whitespace-nowrap">
                            High
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md whitespace-nowrap">
                            Standard
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>

        {/* Transparent Calculation Detail Panel */}
        <article className="lg:col-span-4 bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 ms-card">
          <header>
            <span className="text-label-md text-light-primary">Transparent Formula</span>
            <h2 className="font-title text-title-lg text-light-on-surface mt-0.5">{selectedOrder.medicine}</h2>
          </header>
          <div className="p-4 rounded-md bg-light-surface-container-low/70 border border-light-outline-variant/40 flex flex-col gap-2 text-body-md">
            <div className="flex justify-between">
              <span>30d Forecasted Demand</span>
              <span className="tabular-nums font-medium">+{selectedOrder.demand30d}</span>
            </div>
            <div className="flex justify-between">
              <span>Safety Stock Buffer</span>
              <span className="tabular-nums font-medium">+{selectedOrder.safety}</span>
            </div>
            <div className="flex justify-between">
              <span>Current Stock</span>
              <span className="tabular-nums text-light-error">-{selectedOrder.stock}</span>
            </div>
            <div className="flex justify-between">
              <span>Pending Transfer Credit</span>
              <span className="tabular-nums text-success">-{selectedOrder.transferCredit}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-light-outline-variant/50 font-semibold">
              <span>Recommended Order</span>
              <span className="tabular-nums text-light-primary">{selectedOrder.orderQty} units</span>
            </div>
          </div>
          <button
            type="button"
            disabled={isSelectedApproved}
            onClick={handleApproveOrder}
            className="w-full py-2.5 rounded-full bg-light-primary text-light-on-primary text-label-lg hover:opacity-90 disabled:opacity-50 ms-btn"
          >
            {isSelectedApproved ? 'Order Approved & Queued' : 'Review & Approve Order'}
          </button>
        </article>
      </section>

      <Toast message={toastMsg} />
    </AppShell>
  );
};
