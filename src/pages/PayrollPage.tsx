import React, { useMemo, useState } from 'react';
import {
  Search,
  Play,
  Download,
  Trash2,
  ArrowLeft,
  Calendar,
  Banknote,
  User as UserIcon,
  ArrowUpDown,
  Printer,
  Check,
  X,
  CheckCircle2,
  Eye,
  ChevronDown,
} from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import {
  buildCSV,
  formatCurrency,
  formatPeriodRange,
  formatShortDate,
  normalizePayrollStatus,
} from '../utils/hrmsLogic';
import { Avatar, Modal, StatusText } from '../components/ui';
import { GenerateBatchModal } from '../components/GenerateBatchModal';
import type { BatchStatus, Payslip, PayslipStatus } from '../types/hrms';

const STATUS_META: Record<
  'Draft' | 'Review Ongoing' | 'Confirmed' | 'Paid',
  { dot: string; label: string }
> = {
  Draft: { dot: 'bg-slate-400', label: 'Draft' },
  'Review Ongoing': { dot: 'bg-amber-400', label: 'Review Ongoing' },
  Confirmed: { dot: 'bg-blue-500', label: 'Confirmed' },
  Paid: { dot: 'bg-emerald-500', label: 'Paid' },
};

const WORKFLOW_STATUSES: ('Draft' | 'Review Ongoing' | 'Confirmed' | 'Paid')[] = [
  'Draft',
  'Review Ongoing',
  'Confirmed',
  'Paid',
];

type SortField = 'employee' | 'startDate' | 'endDate' | 'gross' | 'deductions' | 'netPay' | 'status';

export function PayrollPage() {
  const {
    state,
    updatePayslipStatus,
    updatePayslipsBulkStatus,
    deletePayslip,
    generateBatchForEmployees,
    updateBatchStatus,
    deletePayrollBatch,
    updateReimbursementStatus,
    notify,
  } = useHRMS();

  const [tab, setTab] = useState<'payslips' | 'batches' | 'reimbursements' | 'loans'>('payslips');
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);

  // Filters & search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Draft' | 'Review Ongoing' | 'Confirmed' | 'Paid'>('All');
  const [sortField, setSortField] = useState<SortField>('employee');
  const [sortAsc, setSortAsc] = useState(true);

  // Multi-select checkboxes
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatusMenuOpen, setBulkStatusMenuOpen] = useState(false);
  const [batchStatusMenuOpen, setBatchStatusMenuOpen] = useState(false);

  // Modals
  const [preview, setPreview] = useState<Payslip | null>(null);
  const [confirmPayBatchId, setConfirmPayBatchId] = useState<string | null>(null);
  const [confirmDeleteBatchId, setConfirmDeleteBatchId] = useState<string | null>(null);

  const fmt = (n: number) => formatCurrency(n, state.settings.currency);

  const empMap = useMemo(() => {
    const map = new Map(state.employees.map((e) => [e.id, e]));
    return map;
  }, [state.employees]);

  const batchMap = useMemo(() => {
    const map = new Map(state.payrollBatches.map((b) => [b.id, b]));
    return map;
  }, [state.payrollBatches]);

  const activeBatch = activeBatchId ? batchMap.get(activeBatchId) ?? null : null;

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Filtered payslips (either global Payslips tab or inside active Batch detail view)
  const visiblePayslips = useMemo(() => {
    const q = search.trim().toLowerCase();
    const source = activeBatch
      ? state.payslips.filter((p) => activeBatch.payslipIds.includes(p.id))
      : state.payslips;

    const filtered = source.filter((p) => {
      const emp = empMap.get(p.employeeId);
      const norm = normalizePayrollStatus(p.status);
      if (statusFilter !== 'All' && norm !== statusFilter) return false;
      if (!q) return true;
      const batchTitle = p.batchId ? batchMap.get(p.batchId)?.title ?? '' : '';
      return (
        (emp?.name ?? '').toLowerCase().includes(q) ||
        (emp?.badgeId ?? '').toLowerCase().includes(q) ||
        batchTitle.toLowerCase().includes(q) ||
        p.month.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) => {
      const ea = empMap.get(a.employeeId)?.name ?? a.employeeId;
      const eb = empMap.get(b.employeeId)?.name ?? b.employeeId;
      let cmp = 0;
      if (sortField === 'employee') cmp = ea.localeCompare(eb);
      else if (sortField === 'startDate') cmp = (a.startDate ?? '').localeCompare(b.startDate ?? '');
      else if (sortField === 'endDate') cmp = (a.endDate ?? '').localeCompare(b.endDate ?? '');
      else if (sortField === 'gross') cmp = a.basic + a.allowances - (b.basic + b.allowances);
      else if (sortField === 'deductions') cmp = a.deductions - b.deductions;
      else if (sortField === 'netPay') cmp = a.netPay - b.netPay;
      else if (sortField === 'status') cmp = normalizePayrollStatus(a.status).localeCompare(normalizePayrollStatus(b.status));
      return sortAsc ? cmp : -cmp;
    });
  }, [activeBatch, state.payslips, empMap, batchMap, search, statusFilter, sortField, sortAsc]);

  // Filtered batches
  const visibleBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.payrollBatches.filter((b) => {
      const norm = normalizePayrollStatus(b.status);
      if (statusFilter !== 'All' && norm !== statusFilter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.period.toLowerCase().includes(q)
      );
    });
  }, [state.payrollBatches, search, statusFilter]);

  const activeBatchStats = useMemo(() => {
    if (!activeBatch) return { count: 0, gross: 0, deductions: 0, net: 0, needsLook: 0 };
    const items = state.payslips.filter((p) => activeBatch.payslipIds.includes(p.id));
    let gross = 0;
    let deductions = 0;
    let net = 0;
    let needsLook = 0;
    for (const p of items) {
      gross += p.basic + p.allowances;
      deductions += p.deductions;
      net += p.netPay;
      if (p.netPay <= 0) needsLook++;
    }
    return { count: items.length, gross, deductions, net, needsLook };
  }, [activeBatch, state.payslips]);

  const allVisibleSelected =
    visiblePayslips.length > 0 && visiblePayslips.every((p) => selectedIds.has(p.id));

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const p of visiblePayslips) next.delete(p.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const p of visiblePayslips) next.add(p.id);
        return next;
      });
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedVisibleIds = visiblePayslips.filter((p) => selectedIds.has(p.id)).map((p) => p.id);

  const handleBulkStatus = (nextStatus: PayslipStatus) => {
    if (selectedVisibleIds.length === 0) return;
    updatePayslipsBulkStatus(selectedVisibleIds, nextStatus);
    setBulkStatusMenuOpen(false);
    setSelectedIds(new Set());
  };

  const handleDownloadPayslipCsv = (p: Payslip) => {
    const emp = empMap.get(p.employeeId);
    const gross = p.basic + p.allowances;
    const csv = buildCSV(
      ['Employee', 'Badge ID', 'Period', 'Start Date', 'End Date', 'Basic', 'Allowances', 'Gross Pay', 'Deductions', 'Net Pay', 'Status'],
      [[
        emp?.name ?? p.employeeId,
        emp?.badgeId ?? '',
        p.month,
        p.startDate ?? '',
        p.endDate ?? '',
        p.basic,
        p.allowances,
        gross,
        p.deductions,
        p.netPay,
        normalizePayrollStatus(p.status),
      ]]
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payslip-${emp?.badgeId || p.employeeId}-${p.month.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded payslip for ${emp?.name ?? p.employeeId}.`, 'info');
  };

  const switchTab = (next: typeof tab) => {
    setTab(next);
    setActiveBatchId(null);
    setSelectedIds(new Set());
    setStatusFilter('All');
    setSearch('');
    setBulkStatusMenuOpen(false);
    setBatchStatusMenuOpen(false);
  };

  const openBatchDetail = (batchId: string) => {
    setTab('batches');
    setActiveBatchId(batchId);
    setSelectedIds(new Set());
    setStatusFilter('All');
    setSearch('');
    setBulkStatusMenuOpen(false);
    setBatchStatusMenuOpen(false);
  };

  const payBatchTarget = confirmPayBatchId ? batchMap.get(confirmPayBatchId) ?? null : null;
  const deleteBatchTarget = confirmDeleteBatchId ? batchMap.get(confirmDeleteBatchId) ?? null : null;

  const renderPayslipTable = (showBatchCol: boolean) => (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
      <table className="w-full text-sm text-left min-w-[800px]">
        <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
          <tr>
            <th className="px-3 py-3 w-10">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleAllVisible}
                aria-label="Select all visible payslips"
                className="h-4 w-4 accent-[#E54F38] rounded cursor-pointer"
              />
            </th>
            <th className="px-3 py-3">
              <button type="button" onClick={() => toggleSort('employee')} className="inline-flex items-center gap-1 hover:text-[#E54F38] cursor-pointer whitespace-nowrap">
                <ArrowUpDown className="h-3 w-3 text-[#E54F38]" /> Employee
              </button>
            </th>
            <th className="px-3 py-3">
              <button type="button" onClick={() => toggleSort('startDate')} className="inline-flex items-center gap-1 hover:text-[#E54F38] cursor-pointer whitespace-nowrap">
                <ArrowUpDown className="h-3 w-3 text-[#E54F38]" /> Start Date
              </button>
            </th>
            <th className="px-3 py-3">
              <button type="button" onClick={() => toggleSort('endDate')} className="inline-flex items-center gap-1 hover:text-[#E54F38] cursor-pointer whitespace-nowrap">
                <ArrowUpDown className="h-3 w-3 text-[#E54F38]" /> End Date
              </button>
            </th>
            {showBatchCol && <th className="px-3 py-3">Batch</th>}
            <th className="px-3 py-3 text-right">
              <button type="button" onClick={() => toggleSort('gross')} className="inline-flex items-center gap-1 hover:text-[#E54F38] cursor-pointer whitespace-nowrap">
                <ArrowUpDown className="h-3 w-3 text-[#E54F38]" /> Gross Pay
              </button>
            </th>
            <th className="px-3 py-3 text-right">
              <button type="button" onClick={() => toggleSort('deductions')} className="inline-flex items-center gap-1 hover:text-[#E54F38] cursor-pointer whitespace-nowrap">
                <ArrowUpDown className="h-3 w-3 text-[#E54F38]" /> Deduction
              </button>
            </th>
            <th className="px-3 py-3 text-right">
              <button type="button" onClick={() => toggleSort('netPay')} className="inline-flex items-center gap-1 hover:text-[#E54F38] cursor-pointer whitespace-nowrap">
                <ArrowUpDown className="h-3 w-3 text-[#E54F38]" /> Net Pay
              </button>
            </th>
            <th className="px-3 py-3">
              <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 hover:text-[#E54F38] cursor-pointer whitespace-nowrap">
                <ArrowUpDown className="h-3 w-3 text-[#E54F38]" /> Status
              </button>
            </th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {visiblePayslips.map((p) => {
            const emp = empMap.get(p.employeeId);
            const batch = p.batchId ? batchMap.get(p.batchId) : undefined;
            const gross = p.basic + p.allowances;
            const checked = selectedIds.has(p.id);
            const normStatus = normalizePayrollStatus(p.status);
            return (
              <tr
                key={p.id}
                className={`transition-colors ${
                  checked
                    ? 'bg-[#FDF1EF]/70 dark:bg-[#E54F38]/10'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRow(p.id)}
                    aria-label={`Select payslip for ${emp?.name ?? p.employeeId}`}
                    className="h-4 w-4 accent-[#E54F38] rounded cursor-pointer"
                  />
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Avatar name={emp?.name ?? 'Employee'} avatarKey={emp?.avatarKey} src={emp?.photoDataUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate max-w-[200px]">
                        {emp?.name ?? p.employeeId}{' '}
                        {emp?.badgeId && (
                          <span className="font-mono text-[11px] font-normal text-slate-400">
                            ({emp.badgeId})
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                  {p.startDate ?? '—'}
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                  {p.endDate ?? '—'}
                </td>
                {showBatchCol && (
                  <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                    {batch ? (
                      <button
                        type="button"
                        onClick={() => openBatchDetail(batch.id)}
                        className="text-slate-700 dark:text-slate-300 hover:text-[#E54F38] hover:underline font-medium cursor-pointer truncate max-w-[130px] block"
                      >
                        {batch.title}
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                )}
                <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                  {fmt(gross)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {fmt(p.deductions)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono font-semibold text-xs text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                  {fmt(p.netPay)}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <StatusText status={normStatus} />
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreview(p)}
                      aria-label={`Preview payslip for ${emp?.name ?? p.employeeId}`}
                      className="h-7 w-7 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#E54F38] hover:text-[#E54F38] flex items-center justify-center cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPayslipCsv(p)}
                      aria-label={`Download payslip for ${emp?.name ?? p.employeeId}`}
                      className="h-7 w-7 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#E54F38] hover:text-[#E54F38] flex items-center justify-center cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deletePayslip(p.id);
                        setSelectedIds((prev) => {
                          const next = new Set(prev);
                          next.delete(p.id);
                          return next;
                        });
                      }}
                      aria-label={`Delete payslip for ${emp?.name ?? p.employeeId}`}
                      className="h-7 w-7 rounded-md bg-[#E54F38] hover:bg-[#CF422C] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {visiblePayslips.length === 0 && (
            <tr>
              <td colSpan={showBatchCol ? 10 : 9} className="px-4 py-10 text-center text-xs text-slate-400">
                No payslips match the current search or status filter.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  const renderFilterAndSelectionBar = () => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleAllVisible}
          className="rounded-lg border border-[#E54F38]/70 bg-white dark:bg-slate-900 hover:bg-[#FDF1EF] dark:hover:bg-[#E54F38]/10 text-[#E54F38] px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          {allVisibleSelected
            ? `Unselect (${visiblePayslips.length})`
            : `Select (${visiblePayslips.length})`}
        </button>

        {selectedVisibleIds.length > 0 && (
          <>
            <div className="relative">
              <button
                type="button"
                onClick={() => setBulkStatusMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/70 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Update ({selectedVisibleIds.length}) <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {bulkStatusMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1 z-30">
                  {WORKFLOW_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleBulkStatus(st)}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      <span className={`h-2 w-2 rounded-full ${STATUS_META[st].dot}`} />
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleBulkStatus('Paid')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Banknote className="h-3.5 w-3.5" /> Pay Selected ({selectedVisibleIds.length})
            </button>
          </>
        )}
      </div>

      {/* Status Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {WORKFLOW_STATUSES.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(active ? 'All' : st)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-[#E54F38] bg-[#FDF1EF] dark:bg-[#E54F38]/15 text-[#E54F38]'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${STATUS_META[st].dot}`} />
              {st}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Top Switcher Tabs (matching Payslips / Batches with coral counters) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => switchTab('payslips')}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'payslips'
              ? 'border-[#E54F38]/40 bg-[#FDF1EF] dark:bg-[#E54F38]/15 text-[#E54F38]'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="h-5 min-w-5 px-1.5 rounded-full bg-[#E54F38] text-white text-[11px] font-mono font-bold inline-flex items-center justify-center tabular-nums">
            {state.payslips.length}
          </span>
          Payslips
        </button>

        <button
          type="button"
          onClick={() => switchTab('batches')}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'batches'
              ? 'border-[#E54F38]/40 bg-[#FDF1EF] dark:bg-[#E54F38]/15 text-[#E54F38]'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="h-5 min-w-5 px-1.5 rounded-full bg-[#E54F38] text-white text-[11px] font-mono font-bold inline-flex items-center justify-center tabular-nums">
            {state.payrollBatches.length}
          </span>
          Batches
        </button>

        <button
          type="button"
          onClick={() => switchTab('reimbursements')}
          className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'reimbursements'
              ? 'border-[#E54F38]/40 bg-[#FDF1EF] dark:bg-[#E54F38]/15 text-[#E54F38]'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300'
          }`}
        >
          Reimbursements ({state.reimbursements.length})
        </button>

        <button
          type="button"
          onClick={() => switchTab('loans')}
          className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'loans'
              ? 'border-[#E54F38]/40 bg-[#FDF1EF] dark:bg-[#E54F38]/15 text-[#E54F38]'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300'
          }`}
        >
          Loans ({state.loans.length})
        </button>
      </div>

      {/* VIEW 1: PAYSLIPS */}
      {tab === 'payslips' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Payslip</h1>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  aria-label="Search payslips"
                  className="w-48 sm:w-56 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
                />
              </div>
              <button
                type="button"
                onClick={() => setGenerateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Generate
              </button>
            </div>
          </div>

          {renderFilterAndSelectionBar()}
          {renderPayslipTable(true)}
        </div>
      )}

      {/* VIEW 2: BATCHES LIST */}
      {tab === 'batches' && !activeBatch && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current pay period: <strong className="font-medium text-slate-700 dark:text-slate-300">1 Dec 2026 to 31 Dec 2026</strong>
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Batches</h1>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  aria-label="Search batches"
                  className="w-48 sm:w-56 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
                />
              </div>
              <select
                aria-label="Filter batches by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
              >
                <option value="All">All Statuses</option>
                {WORKFLOW_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setGenerateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Generate
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[820px]">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Pay date</th>
                  <th className="px-4 py-3 text-right">People</th>
                  <th className="px-4 py-3 text-right">Gross</th>
                  <th className="px-4 py-3 text-right">Deductions</th>
                  <th className="px-4 py-3 text-right">Net</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleBatches.map((batch) => {
                  const items = state.payslips.filter((p) => batch.payslipIds.includes(p.id));
                  const gross = batch.grossAmount ?? items.reduce((s, p) => s + p.basic + p.allowances, 0);
                  const deductions = batch.deductionsAmount ?? items.reduce((s, p) => s + p.deductions, 0);
                  const net = items.length > 0 ? items.reduce((s, p) => s + p.netPay, 0) : batch.totalAmount;
                  const normStatus = normalizePayrollStatus(batch.status);
                  return (
                    <tr
                      key={batch.id}
                      onClick={() => openBatchDetail(batch.id)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {batch.title}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatPeriodRange(batch.startDate, batch.endDate, batch.period)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatShortDate(batch.payDate ?? batch.paidDate ?? batch.createdDate)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {items.length || batch.payslipIds.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {fmt(gross)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {fmt(deductions)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-xs text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {fmt(net)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText status={normStatus} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openBatchDetail(batch.id)}
                            className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#E54F38] hover:text-[#E54F38] cursor-pointer"
                          >
                            {normStatus === 'Paid' ? 'View' : 'Review'}
                          </button>
                          {normStatus !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBatchId(batch.id)}
                              aria-label={`Delete batch ${batch.title}`}
                              className="h-7 w-7 rounded-md border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {visibleBatches.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-xs text-slate-400">
                      No payroll batches yet. Click &ldquo;Generate&rdquo; to select employees and create a batch.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: BATCH DETAIL / REVIEW */}
      {tab === 'batches' && activeBatch && (
        <div className="space-y-4">
          {/* Header Row */}
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {activeBatch.title}
                </h1>
                <StatusText status={normalizePayrollStatus(activeBatch.status)} />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Period <strong className="font-semibold text-slate-900 dark:text-white">{formatPeriodRange(activeBatch.startDate, activeBatch.endDate, activeBatch.period)}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1">
                  <Banknote className="h-3.5 w-3.5 text-slate-400" />
                  Pay date <strong className="font-semibold text-slate-900 dark:text-white">{formatShortDate(activeBatch.payDate ?? activeBatch.paidDate ?? activeBatch.createdDate)}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1">
                  <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                  Run by <strong className="font-semibold text-slate-900 dark:text-white">{activeBatch.runBy || 'admin'}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search"
                    aria-label="Search batch payslips"
                    className="w-44 sm:w-52 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveBatchId(null);
                    setSelectedIds(new Set());
                    setStatusFilter('All');
                    setSearch('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#E54F38] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Batches
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setBatchStatusMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#E54F38] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    Change Status <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {batchStatusMenuOpen && (
                    <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1 z-30">
                      {WORKFLOW_STATUSES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            updateBatchStatus(activeBatch.id, st as BatchStatus);
                            setBatchStatusMenuOpen(false);
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                        >
                          <span className={`h-2 w-2 rounded-full ${STATUS_META[st].dot}`} />
                          {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {normalizePayrollStatus(activeBatch.status) !== 'Paid' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmPayBatchId(activeBatch.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Banknote className="h-3.5 w-3.5" /> Pay All ({fmt(activeBatchStats.net)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBatchId(activeBatch.id)}
                      aria-label="Delete batch"
                      className="h-8 w-8 rounded-lg border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 6-Cell KPI Strip (matching Screenshot 3) */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Payslips</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">{activeBatchStats.count}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">active employees</p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Gross</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">{fmt(activeBatchStats.gross)}</p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Deductions</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">{fmt(activeBatchStats.deductions)}</p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Net</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">{fmt(activeBatchStats.net)}</p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Needs a look</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">{activeBatchStats.needsLook}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">net pay zero or below</p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Failed</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">0</p>
            </div>
          </div>

          {renderFilterAndSelectionBar()}
          {renderPayslipTable(false)}
        </div>
      )}

      {/* VIEW 4: REIMBURSEMENTS */}
      {tab === 'reimbursements' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {state.reimbursements.map((r) => {
            const emp = empMap.get(r.employeeId);
            return (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{r.title}</p>
                  <p className="text-xs text-slate-500">{emp?.name ?? r.employeeId} · {r.category} · {r.date}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono font-bold text-sm tabular-nums">{fmt(r.amount)}</span>
                  {r.status === 'requested' ? (
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => updateReimbursementStatus(r.id, 'approved')} aria-label="Approve reimbursement" className="h-8 w-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center cursor-pointer"><Check className="h-4 w-4" /></button>
                      <button type="button" onClick={() => updateReimbursementStatus(r.id, 'rejected')} aria-label="Reject reimbursement" className="h-8 w-8 rounded-lg bg-red-600 text-white flex items-center justify-center cursor-pointer"><X className="h-4 w-4" /></button>
                    </div>
                  ) : <StatusText status={r.status} />}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 5: LOANS */}
      {tab === 'loans' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[600px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Type</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3 text-right">Remaining</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.loans.map((ln) => {
                const emp = empMap.get(ln.employeeId);
                return (
                  <tr key={ln.id}>
                    <td className="px-4 py-3 font-medium">{emp?.name ?? ln.employeeId}</td>
                    <td className="px-4 py-3 text-xs">{ln.type}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{fmt(ln.amount)}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{fmt(ln.remaining)}</td>
                    <td className="px-4 py-3"><StatusText status={ln.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Generate Batch Modal (Select Employees → Draft Batch → Review) */}
      <GenerateBatchModal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        employees={state.employees}
        currency={state.settings.currency}
        onGenerate={generateBatchForEmployees}
        onCreated={(batch) => {
          openBatchDetail(batch.id);
        }}
      />

      {/* Pay All Batch Confirmation Modal */}
      <Modal
        open={Boolean(payBatchTarget)}
        onClose={() => setConfirmPayBatchId(null)}
        size="sm"
        title="Pay All in Batch"
        subtitle={payBatchTarget ? `${payBatchTarget.title} · ${payBatchTarget.code}` : ''}
      >
        {payBatchTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Pay all <strong className="font-mono">{payBatchTarget.payslipIds.length}</strong> employees in <strong>{payBatchTarget.title}</strong> and mark this batch as <strong>Paid</strong>?
            </p>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 px-4 py-3 flex items-center justify-between text-sm">
              <span className="text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Total Disbursal
              </span>
              <span className="font-mono font-bold text-emerald-900 dark:text-emerald-200 tabular-nums">
                {fmt(
                  state.payslips
                    .filter((p) => payBatchTarget.payslipIds.includes(p.id))
                    .reduce((s, p) => s + p.netPay, 0)
                )}
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmPayBatchId(null)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateBatchStatus(payBatchTarget.id, 'Paid');
                  setConfirmPayBatchId(null);
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm &amp; Pay All
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Batch Confirmation Modal */}
      <Modal
        open={Boolean(deleteBatchTarget)}
        onClose={() => setConfirmDeleteBatchId(null)}
        size="sm"
        title="Delete Payroll Batch"
        subtitle={deleteBatchTarget?.title}
      >
        {deleteBatchTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This will delete <strong>{deleteBatchTarget.title}</strong> and remove its{' '}
              <strong className="font-mono">{deleteBatchTarget.payslipIds.length}</strong> draft/unpaid payslips.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDeleteBatchId(null)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = deleteBatchTarget.id;
                  deletePayrollBatch(id);
                  if (activeBatchId === id) setActiveBatchId(null);
                  setConfirmDeleteBatchId(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                Delete Batch
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Payslip Preview Modal */}
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title="Payslip Summary"
        subtitle={preview ? `${preview.month} · ${formatPeriodRange(preview.startDate, preview.endDate, preview.issuedDate)}` : ''}
      >
        {preview && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{empMap.get(preview.employeeId)?.name ?? preview.employeeId}</p>
                <p className="text-xs text-slate-500">{state.settings.companyName}</p>
              </div>
              <StatusText status={normalizePayrollStatus(preview.status)} />
            </div>
            <div className="space-y-2 font-mono text-xs tabular-nums">
              <div className="flex justify-between"><span>Basic Salary</span><span>{fmt(preview.basic)}</span></div>
              <div className="flex justify-between"><span>Allowances</span><span className="text-emerald-600">+{fmt(preview.allowances)}</span></div>
              <div className="flex justify-between"><span>Gross Pay</span><span className="font-semibold">{fmt(preview.basic + preview.allowances)}</span></div>
              <div className="flex justify-between"><span>Deductions &amp; Tax</span><span className="text-red-600">-{fmt(preview.deductions)}</span></div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2 text-sm font-bold">
                <span>Net Pay</span><span>{fmt(preview.netPay)}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <select
                aria-label="Update payslip status"
                value={normalizePayrollStatus(preview.status)}
                onChange={(e) => {
                  const st = e.target.value as PayslipStatus;
                  updatePayslipStatus(preview.id, st);
                  setPreview({ ...preview, status: st });
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
              >
                {WORKFLOW_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
                <button type="button" onClick={() => setPreview(null)} className="px-4 py-2 rounded-lg bg-[#E54F38] text-white text-xs font-semibold cursor-pointer">Done</button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
