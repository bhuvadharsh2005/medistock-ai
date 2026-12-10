import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { MaterialIcon } from '../components/MaterialIcon';
import { Toast } from '../components/ui/Toast';
import { PillSelect, SelectOption } from '../components/ui/PillSelect';
import { useToast } from '../hooks/useToast';

const REPORT_FACILITY_OPTIONS: readonly SelectOption[] = [
  { value: 'All Facilities', label: 'All Facilities' },
  { value: 'Metro General', label: 'Metro General' },
  { value: 'St. Jude Regional', label: 'St. Jude Regional' },
  { value: 'Mercy Valley', label: 'Mercy Valley' },
  { value: 'Northside Hub', label: 'Northside Hub' },
  { value: 'Riverview Clinic', label: 'Riverview Clinic' },
];

const REPORT_DATE_OPTIONS: readonly SelectOption[] = [
  { value: 'December 2026', label: 'December 2026' },
  { value: 'Q4 2026', label: 'Q4 2026' },
];
import { apiClient } from '../services/api';

const BACKEND_SLUG_MAP: Record<string, string> = {
  inventory_health: 'inventory-health',
  medicine_consumption: 'consumption',
  stockout_prediction: 'stockout',
  expiry_wastage: 'expiry',
  redistribution: 'redistribution',
  procurement: 'procurement',
};

interface ReportDefinition {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly csvToast: string;
  readonly pdfToast: string;
}

const REPORT_CARDS: readonly ReportDefinition[] = [
  {
    slug: 'inventory_health',
    title: 'Inventory Health Report',
    description: 'Batch-level stock status across all 156 tracked medicines.',
    csvToast: 'Exported Inventory Health CSV',
    pdfToast: 'Generated Inventory Health PDF',
  },
  {
    slug: 'medicine_consumption',
    title: 'Medicine Consumption Report',
    description: 'Daily & monthly usage velocity by therapeutic category.',
    csvToast: 'Exported Consumption CSV',
    pdfToast: 'Generated Consumption PDF',
  },
  {
    slug: 'stockout_prediction',
    title: 'Stockout Prediction Report',
    description: 'Lead-time risk analysis and projected zero-stock dates.',
    csvToast: 'Exported Stockout CSV',
    pdfToast: 'Generated Stockout PDF',
  },
  {
    slug: 'expiry_wastage',
    title: 'Expiry & Wastage Report',
    description: 'FEFO compliance and 7/30/90-day expiry exposure.',
    csvToast: 'Exported Expiry CSV',
    pdfToast: 'Generated Expiry PDF',
  },
  {
    slug: 'redistribution',
    title: 'Redistribution Report',
    description: 'Approved inter-facility transfers and savings realized.',
    csvToast: 'Exported Redistribution CSV',
    pdfToast: 'Generated Redistribution PDF',
  },
  {
    slug: 'procurement',
    title: 'Procurement Report',
    description: 'Recommended order quantities and supplier lead-time audit.',
    csvToast: 'Exported Procurement CSV',
    pdfToast: 'Generated Procurement PDF',
  },
];

export const ReportsAnalytics: React.FC = () => {
  const [facilityScope, setFacilityScope] = useState('All Facilities');
  const [dateScope, setDateScope] = useState('December 2026');
  const { toastMsg, showToast } = useToast();

  const handleExportCsv = async (report: ReportDefinition) => {
    const backendSlug = BACKEND_SLUG_MAP[report.slug] || report.slug;
    try {
      await apiClient.downloadReport(backendSlug, 'csv', facilityScope, dateScope);
      showToast(`${report.csvToast} (${facilityScope})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to export CSV report');
    }
  };

  const handleExportPdf = async (report: ReportDefinition) => {
    const backendSlug = BACKEND_SLUG_MAP[report.slug] || report.slug;
    try {
      await apiClient.downloadReport(backendSlug, 'pdf', facilityScope, dateScope);
      showToast(`${report.pdfToast} (${facilityScope})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to export PDF report');
    }
  };

  return (
    <AppShell
      headerContent={(openMobileSidebar) => (
        <>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openMobileSidebar}
              aria-label="Open navigation"
              className="lg:hidden w-10 h-10 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 inline-flex items-center justify-center"
            >
              <MaterialIcon name="menu" className="text-[20px]" />
            </button>
            <PillSelect
              ariaLabel="Filter by facility"
              value={facilityScope}
              options={REPORT_FACILITY_OPTIONS}
              onChange={setFacilityScope}
            />
            <PillSelect
              ariaLabel="Filter by date"
              value={dateScope}
              options={REPORT_DATE_OPTIONS}
              onChange={setDateScope}
            />
          </div>
          <Link
            to="/settings"
            className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50"
          >
            <img src="/assets/avatar_elena.jpg" alt="Dr. Elena Vance" className="w-7 h-7 rounded-full object-cover" />
            <span className="font-label text-label-md text-light-on-surface">Elena V.</span>
          </Link>
        </>
      )}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Supply Chain Reports</h1>
        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
          Preview, filter, and export operational intelligence across {facilityScope} · {dateScope}.
        </p>
      </div>

      {/* 6 Report Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
        {REPORT_CARDS.map((report) => (
          <article
            key={report.title}
            className="bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-4 ms-card"
          >
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">{report.title}</h2>
              <p className="text-body-sm text-light-on-surface-variant mt-1">{report.description}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleExportCsv(report)}
                className="px-3.5 py-1.5 rounded-full border border-light-outline-variant text-label-md ms-btn"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf(report)}
                className="px-3.5 py-1.5 rounded-full bg-light-inverse-surface text-light-inverse-on-surface text-label-md ms-btn"
              >
                Export PDF
              </button>
            </div>
          </article>
        ))}
      </section>

      <Toast message={toastMsg} />
    </AppShell>
  );
};
