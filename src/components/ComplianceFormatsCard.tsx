import { useState } from 'react';
import { FileSpreadsheet, FileText, Calendar } from 'lucide-react';
import {
  COMPLIANCE_FORMATS,
  downloadComplianceFormat,
  formatMonthLabel,
  type ComplianceFileType,
  type ComplianceFormatId,
} from '../utils/complianceFormats';
import type { Employee } from '../types/hrms';

interface ComplianceFormatsCardProps {
  employee: Employee;
  companyName: string;
  onDownloaded?: (message: string) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
  monthInputId?: string;
}

export function ComplianceFormatsCard({
  employee,
  companyName,
  onDownloaded,
  title = '6. Formats required (Excel and PDF)',
  subtitle = 'Select the month and download demo statutory files',
  compact = false,
  monthInputId = 'compliance-month',
}: ComplianceFormatsCardProps) {
  const [selectedMonth, setSelectedMonth] = useState('2026-12');

  const handleDownload = (formatId: ComplianceFormatId, fileType: ComplianceFileType) => {
    const month = selectedMonth || '2026-12';
    const filename = downloadComplianceFormat(employee, formatId, fileType, month, companyName);
    onDownloaded?.(`Downloaded ${filename} (${formatMonthLabel(month)}).`);
  };

  return (
    <section
      className={
        compact
          ? 'space-y-3'
          : 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4'
      }
    >
      <div
        className={
          compact
            ? 'flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2'
            : 'flex flex-col sm:flex-row sm:items-center justify-between gap-3'
        }
      >
        <div>
          <h2
            className={
              compact
                ? 'font-display text-sm font-bold text-slate-900 dark:text-white'
                : 'font-display text-base font-bold text-slate-900 dark:text-white'
            }
          >
            {title}
          </h2>
          {!compact && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor={monthInputId}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
          >
            <Calendar className="h-3.5 w-3.5 text-[#E54F38]" />
            Month
          </label>
          <input
            id={monthInputId}
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
          />
        </div>
      </div>

      <div
        className={
          compact
            ? 'divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden'
            : 'grid grid-cols-1 md:grid-cols-3 gap-3'
        }
      >
        {COMPLIANCE_FORMATS.map((fmt) => (
          <div
            key={fmt.id}
            className={
              compact
                ? 'flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/40 px-4 py-2.5'
                : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-4 py-3 flex items-center justify-between gap-3'
            }
          >
            <span className="text-xs font-medium text-slate-800 dark:text-slate-100">
              {fmt.label}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleDownload(fmt.id, 'excel')}
                aria-label={`Download ${fmt.label} Excel for ${formatMonthLabel(selectedMonth)}`}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </button>
              <button
                type="button"
                onClick={() => handleDownload(fmt.id, 'pdf')}
                aria-label={`Download ${fmt.label} PDF for ${formatMonthLabel(selectedMonth)}`}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:text-red-400 transition-colors cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
