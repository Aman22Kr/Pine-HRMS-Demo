import React, { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { Avatar, Modal } from './ui';
import { computeEmployeeMonthlyPay, formatCurrency } from '../utils/hrmsLogic';
import type { Employee, PayrollBatch, Payslip } from '../types/hrms';

interface GenerateBatchModalProps {
  open: boolean;
  onClose: () => void;
  employees: Employee[];
  currency: string;
  onGenerate: (params: {
    title: string;
    startDate: string;
    endDate: string;
    payDate: string;
    employeeIds: string[];
    status?: Payslip['status'];
  }) => PayrollBatch | null;
  onCreated?: (batch: PayrollBatch) => void;
}

export function GenerateBatchModal({
  open,
  onClose,
  employees,
  currency,
  onGenerate,
  onCreated,
}: GenerateBatchModalProps) {
  const [title, setTitle] = useState('December 2026 Payroll');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [payDate, setPayDate] = useState('2027-01-05');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'Active'),
    [employees]
  );

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const e of activeEmployees) set.add(e.department);
    return ['All', ...Array.from(set).sort()];
  }, [activeEmployees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeEmployees.filter((e) => {
      if (department !== 'All' && e.department !== department) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.badgeId.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
      );
    });
  }, [activeEmployees, search, department]);

  const filteredAllSelected =
    filtered.length > 0 && filtered.every((e) => selectedIds.has(e.id));

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (filteredAllSelected) {
        for (const e of filtered) next.delete(e.id);
      } else {
        for (const e of filtered) next.add(e.id);
      }
      return next;
    });
  };

  const totals = useMemo(() => {
    let gross = 0;
    let deductions = 0;
    let net = 0;
    for (const e of activeEmployees) {
      if (!selectedIds.has(e.id)) continue;
      const pay = computeEmployeeMonthlyPay(e);
      gross += pay.gross;
      deductions += pay.deductions;
      net += pay.netPay;
    }
    return { gross, deductions, net };
  }, [activeEmployees, selectedIds]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.size === 0) return;
    const created = onGenerate({
      title: title.trim() || 'Payroll Batch',
      startDate,
      endDate,
      payDate,
      employeeIds: Array.from(selectedIds),
      status: 'Draft',
    });
    if (created) {
      setSelectedIds(new Set());
      setSearch('');
      onClose();
      onCreated?.(created);
    }
  };

  const fmt = (n: number) => formatCurrency(n, currency);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title="Generate Payroll Batch"
      subtitle="Select employees to generate draft payslips into one batch for review and bulk payout"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Batch Period Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="gen-batch-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Batch Name
            </label>
            <input
              id="gen-batch-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="December 2026 Payroll"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
            />
          </div>
          <div>
            <label htmlFor="gen-start-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Start Date
            </label>
            <input
              id="gen-start-date"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label htmlFor="gen-end-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              End Date
            </label>
            <input
              id="gen-end-date"
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label htmlFor="gen-pay-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Pay Date
            </label>
            <input
              id="gen-pay-date"
              type="date"
              required
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>

        {/* Employee Picker Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-1 items-center gap-2">
            <div className="relative flex-1 max-w-xs">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee or badge..."
                aria-label="Search employees for batch"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
              />
            </div>
            <select
              aria-label="Filter employees by department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Departments' : d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectFiltered}
              className="rounded-lg border border-[#E54F38]/60 text-[#E54F38] hover:bg-[#FDF1EF] dark:hover:bg-[#E54F38]/10 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {filteredAllSelected ? `Unselect (${filtered.length})` : `Select All (${filtered.length})`}
            </button>
            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Selectable Employee Table */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-h-[300px] overflow-y-auto">
          <table className="w-full text-xs text-left min-w-[600px]">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 sticky top-0 border-b border-slate-200 dark:border-slate-700 z-10">
              <tr>
                <th className="px-3 py-2.5 w-10">
                  <input
                    type="checkbox"
                    checked={filteredAllSelected}
                    onChange={toggleSelectFiltered}
                    aria-label="Toggle all visible employees"
                    className="h-4 w-4 accent-[#E54F38] rounded cursor-pointer"
                  />
                </th>
                <th className="px-3 py-2.5">Employee</th>
                <th className="px-3 py-2.5">Department</th>
                <th className="px-3 py-2.5 text-right">Est. Gross</th>
                <th className="px-3 py-2.5 text-right">Deductions</th>
                <th className="px-3 py-2.5 text-right">Est. Net Pay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((emp) => {
                const checked = selectedIds.has(emp.id);
                const pay = computeEmployeeMonthlyPay(emp);
                return (
                  <tr
                    key={emp.id}
                    onClick={() => toggleOne(emp.id)}
                    className={`cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#FDF1EF]/70 dark:bg-[#E54F38]/10'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOne(emp.id)}
                        aria-label={`Select ${emp.name}`}
                        className="h-4 w-4 accent-[#E54F38] rounded cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Avatar name={emp.name} avatarKey={emp.avatarKey} src={emp.photoDataUrl} size="xs" />
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {emp.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">{emp.badgeId}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{emp.department}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{fmt(pay.gross)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-500">{fmt(pay.deductions)}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {fmt(pay.netPay)}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No matching employees found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Summary & Submit Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-4 py-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
              <Users className="h-3.5 w-3.5 text-[#E54F38]" />
              {selectedIds.size} selected
            </span>
            <span className="text-slate-500 tabular-nums">
              Gross: <strong className="font-mono text-slate-800 dark:text-slate-200">{fmt(totals.gross)}</strong>
            </span>
            <span className="text-slate-500 tabular-nums">
              Net Total: <strong className="font-mono text-[#E54F38]">{fmt(totals.net)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedIds.size === 0}
              className="px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Generate Batch ({selectedIds.size})
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
