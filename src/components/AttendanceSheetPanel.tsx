import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Download,
  Upload,
  AlertCircle,
  Eye,
  Trash2,
  CheckCircle2,
  Calculator,
} from 'lucide-react';
import { Modal } from './ui';
import {
  buildAttendanceRecordsFromMatrix,
  buildAttendanceSalarySummaryBytes,
  buildSampleAttendanceMatrixBytes,
  calculateSalaryFromMatrix,
  isAttendanceMatrixSheet,
  parseAttendanceMatrixSheet,
  type MatrixEmployeeRow,
  type ParsedAttendanceMatrix,
  type SalaryCalcBasis,
} from '../utils/attendanceMatrix';
import { formatCurrency } from '../utils/hrmsLogic';
import { safeReadStorage, safeRemoveStorage, safeWriteStorage } from '../utils/storage';
import type { AttendanceRecord, Employee } from '../types/hrms';

const SHEET_STORAGE_KEY = 'pine_hrms_attendance_sheet_v1';

interface SavedSheetState {
  fileName: string;
  matrix: ParsedAttendanceMatrix;
  basis: SalaryCalcBasis;
  baseDays: number;
  shiftHours: number;
  defaultWage: number;
  wageOverrides: Record<string, number>;
}

interface AttendanceSheetPanelProps {
  employees: Employee[];
  currency: string;
  onSyncLogs: (records: Omit<AttendanceRecord, 'id'>[]) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function AttendanceSheetPanel({
  employees,
  currency,
  onSyncLogs,
  onNotify,
}: AttendanceSheetPanelProps) {
  const initialSaved = useMemo(() => safeReadStorage<SavedSheetState | null>(SHEET_STORAGE_KEY, null), []);

  const [fileName, setFileName] = useState(initialSaved?.fileName ?? '');
  const [matrix, setMatrix] = useState<ParsedAttendanceMatrix | null>(initialSaved?.matrix ?? null);
  const [month, setMonth] = useState(initialSaved?.matrix?.month ?? '2026-12');
  const [basis, setBasis] = useState<SalaryCalcBasis>(initialSaved?.basis ?? 'days');
  const [baseDays, setBaseDays] = useState<number>(initialSaved?.baseDays ?? 30);
  const [shiftHours, setShiftHours] = useState<number>(initialSaved?.shiftHours ?? 8);
  const [defaultWage, setDefaultWage] = useState<number>(initialSaved?.defaultWage ?? 15000);
  const [wageOverrides, setWageOverrides] = useState<Record<string, number>>(initialSaved?.wageOverrides ?? {});
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [inspectRow, setInspectRow] = useState<MatrixEmployeeRow | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const persist = (next: SavedSheetState | null) => {
    if (!next) {
      safeRemoveStorage(SHEET_STORAGE_KEY);
      return;
    }
    safeWriteStorage(SHEET_STORAGE_KEY, next);
  };

  const updateAndPersist = (patch: Partial<SavedSheetState>) => {
    const activeMatrix = patch.matrix ?? matrix;
    if (!activeMatrix) return;
    persist({
      fileName: patch.fileName ?? fileName,
      matrix: activeMatrix,
      basis: patch.basis ?? basis,
      baseDays: patch.baseDays ?? baseDays,
      shiftHours: patch.shiftHours ?? shiftHours,
      defaultWage: patch.defaultWage ?? defaultWage,
      wageOverrides: patch.wageOverrides ?? wageOverrides,
    });
  };

  const handleFile = async (file: File) => {
    setError('');
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls') && !lower.endsWith('.csv')) {
      setError('Please upload an Excel (.xlsx, .xls) or CSV (.csv) attendance sheet.');
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array', cellDates: false });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) {
        setError('The uploaded workbook has no sheets.');
        return;
      }
      const aoa = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
        header: 1,
        defval: '',
        raw: false, // keeps formatted Excel time strings like "8:33 AM" intact!
      });

      if (!isAttendanceMatrixSheet(aoa)) {
        setError(
          'Could not detect the monthly In/Out (I / O) attendance grid. Expected day numbers (1..30) with I / O sub-headers and a Name column. Download the sample matrix to check the expected format.'
        );
        return;
      }

      const parsed = parseAttendanceMatrixSheet(aoa, employees, month, defaultWage, sheetName);
      if (parsed.employees.length === 0) {
        setError('Header detected, but no employee attendance rows were found.');
        return;
      }

      const nextBaseDays = parsed.dayCount >= 28 ? parsed.dayCount : 26;
      setFileName(file.name);
      setMatrix(parsed);
      setBaseDays(nextBaseDays);
      setWageOverrides({});
      persist({
        fileName: file.name,
        matrix: parsed,
        basis,
        baseDays: nextBaseDays,
        shiftHours,
        defaultWage,
        wageOverrides: {},
      });
      onNotify(`Calculated attendance for ${parsed.employees.length} employees (${parsed.dayCount} days).`);
    } catch {
      setError('Could not read the Excel file. Please verify it is a valid .xlsx, .xls, or .csv file.');
    }
  };

  const handleDownloadSample = () => {
    const bytes = buildSampleAttendanceMatrixBytes(30);
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sample-attendance-matrix-${month}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded sample monthly attendance matrix (.xlsx).', 'info');
  };

  const handleExportSummary = () => {
    if (!matrix) return;
    const bytes = buildAttendanceSalarySummaryBytes(matrix, wageOverrides, basis, baseDays, shiftHours);
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-salary-summary-${month}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported salary calculation sheet for ${matrix.employees.length} employees.`);
  };

  const handleSyncToLogs = () => {
    if (!matrix) return;
    const records = buildAttendanceRecordsFromMatrix(matrix, employees);
    if (records.length === 0) {
      onNotify('No employee names in this sheet matched the active Employee directory yet.', 'info');
      return;
    }
    onSyncLogs(records);
  };

  const handleClear = () => {
    setFileName('');
    setMatrix(null);
    setWageOverrides({});
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    persist(null);
  };

  const handleMonthChange = (nextMonth: string) => {
    setMonth(nextMonth);
    if (!matrix || !/^\d{4}-\d{2}$/.test(nextMonth)) return;
    const updated: ParsedAttendanceMatrix = {
      ...matrix,
      month: nextMonth,
      employees: matrix.employees.map((emp) => ({
        ...emp,
        days: emp.days.map((d) => ({
          ...d,
          date: `${nextMonth}-${String(d.day).padStart(2, '0')}`,
        })),
      })),
    };
    setMatrix(updated);
    updateAndPersist({ matrix: updated });
  };

  const totals = useMemo(() => {
    if (!matrix) {
      return { employees: 0, daysWorked: 0, hoursWorked: 0, totalSalary: 0, missingPunches: 0, matched: 0 };
    }
    let daysWorked = 0;
    let hoursWorked = 0;
    let totalSalary = 0;
    let missingPunches = 0;
    let matched = 0;
    for (const row of matrix.employees) {
      const wage = wageOverrides[row.name] ?? (row.matchedEmployeeId ? row.defaultMonthlyWage : defaultWage);
      const calc = calculateSalaryFromMatrix(row, wage, basis, baseDays, shiftHours);
      daysWorked += row.daysWorked;
      hoursWorked += row.totalHours;
      totalSalary += calc.earnedSalary;
      missingPunches += row.missingPunches;
      if (row.matchedEmployeeId) matched++;
    }
    return {
      employees: matrix.employees.length,
      daysWorked,
      hoursWorked: Math.round(hoursWorked * 100) / 100,
      totalSalary,
      missingPunches,
      matched,
    };
  }, [matrix, wageOverrides, defaultWage, basis, baseDays, shiftHours]);

  const fmt = (n: number) => formatCurrency(n, currency);

  return (
    <div className="space-y-5">
      {/* Upload Dropzone Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-start sm:items-center gap-2">
              <Calculator className="h-4 w-4 text-[#E54F38] shrink-0 mt-1 sm:mt-0" />
              <span>Upload Monthly Attendance Sheet (Excel)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Upload your In/Out (I / O) matrix sheet to automatically compute days worked, total hours, and earned salary.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#E54F38] hover:text-[#E54F38] cursor-pointer whitespace-nowrap self-start sm:self-center"
          >
            <Download className="h-3.5 w-3.5" /> Sample Matrix (.xlsx)
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handleFile(f);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-xl border-2 border-dashed px-6 py-6 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-[#E54F38] bg-[#FDF1EF]/60 dark:bg-[#E54F38]/10'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-800/30 hover:border-[#E54F38]/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
            aria-label="Upload monthly attendance matrix Excel file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
            className="hidden"
          />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <FileSpreadsheet className="h-7 w-7 text-[#E54F38] shrink-0" />
            <div className="text-center sm:text-left">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {fileName ? `Loaded: ${fileName}` : 'Click to upload or drag & drop monthly Excel attendance sheet'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Supports .xlsx, .xls, and .csv with Day 1–31 columns and I / O (AM/PM or 24h) punch entries
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-3.5 py-1.5 text-xs font-semibold sm:ml-4 shrink-0">
              <Upload className="h-3.5 w-3.5" /> {matrix ? 'Replace File' : 'Choose Excel'}
            </span>
          </div>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Calculation Controls & Results */}
      {matrix && (
        <>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label htmlFor="sheet-month" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Wage Month
                </label>
                <input
                  id="sheet-month"
                  type="month"
                  value={month}
                  onChange={(e) => handleMonthChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label htmlFor="sheet-basis" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Salary Calculation Basis
                </label>
                <select
                  id="sheet-basis"
                  value={basis}
                  onChange={(e) => {
                    const next = e.target.value as SalaryCalcBasis;
                    setBasis(next);
                    updateAndPersist({ basis: next });
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                >
                  <option value="days">By Days Worked</option>
                  <option value="hours">By Hours Worked</option>
                </select>
              </div>

              <div>
                <label htmlFor="sheet-base-days" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Working Days / Month
                </label>
                <input
                  id="sheet-base-days"
                  type="number"
                  min="1"
                  max="31"
                  value={baseDays}
                  onChange={(e) => {
                    const val = Math.max(1, Number(e.target.value) || 26);
                    setBaseDays(val);
                    updateAndPersist({ baseDays: val });
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="sheet-shift-hrs" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Standard Hrs / Day
                </label>
                <input
                  id="sheet-shift-hrs"
                  type="number"
                  min="1"
                  max="24"
                  step="0.5"
                  value={shiftHours}
                  onChange={(e) => {
                    const val = Math.max(1, Number(e.target.value) || 8);
                    setShiftHours(val);
                    updateAndPersist({ shiftHours: val });
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="sheet-default-wage" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Default Monthly Wage (₹)
                </label>
                <input
                  id="sheet-default-wage"
                  type="number"
                  min="0"
                  value={defaultWage}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    setDefaultWage(val);
                    updateAndPersist({ defaultWage: val });
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {matrix.dayCount} days detected
                </span>
                <span>{totals.matched} of {totals.employees} matched to directory</span>
                {totals.missingPunches > 0 && (
                  <span className="text-amber-700 dark:text-amber-400 font-medium">
                    {totals.missingPunches} single-punch {totals.missingPunches === 1 ? 'entry' : 'entries'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-red-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
                <button
                  type="button"
                  onClick={handleSyncToLogs}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E54F38]/60 text-[#E54F38] hover:bg-[#FDF1EF] dark:hover:bg-[#E54F38]/10 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Sync Matched Logs
                </button>
                <button
                  type="button"
                  onClick={handleExportSummary}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export Summary (.xlsx)
                </button>
              </div>
            </div>
          </div>

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Employees</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totals.employees}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Days Worked</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totals.daysWorked}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Hours Worked</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totals.hoursWorked.toFixed(1)}h
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Calculated Salary</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#E54F38] tabular-nums">
                {fmt(totals.totalSalary)}
              </p>
            </div>
          </div>

          {/* Summary Table */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[860px]">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Sl No</th>
                  <th className="px-4 py-3">Employee Name</th>
                  <th className="px-4 py-3 text-right">Days Worked</th>
                  <th className="px-4 py-3 text-right">Complete / Single</th>
                  <th className="px-4 py-3 text-right">Hours Worked</th>
                  <th className="px-4 py-3 text-right">Monthly Wage (₹)</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                  <th className="px-4 py-3 text-right">Calculated Salary</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {matrix.employees.map((row) => {
                  const effectiveWage =
                    wageOverrides[row.name] ??
                    (row.matchedEmployeeId ? row.defaultMonthlyWage : defaultWage);
                  const calc = calculateSalaryFromMatrix(row, effectiveWage, basis, baseDays, shiftHours);
                  return (
                    <tr key={`${row.slNo}-${row.name}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{row.slNo}</td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                          {row.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {row.matchedBadgeId ? `Matched · ${row.matchedBadgeId}` : 'Not in directory · Using editable wage'}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {row.daysWorked}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {row.completeDays}
                        {row.missingPunches > 0 ? (
                          <span className="text-amber-600 dark:text-amber-400"> / {row.missingPunches} single</span>
                        ) : (
                          ' / 0'
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {row.totalHours.toFixed(2)}h
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          min="0"
                          aria-label={`Monthly wage for ${row.name}`}
                          value={effectiveWage}
                          onChange={(e) => {
                            const nextVal = Math.max(0, Number(e.target.value) || 0);
                            const nextOverrides = { ...wageOverrides, [row.name]: nextVal };
                            setWageOverrides(nextOverrides);
                            updateAndPersist({ wageOverrides: nextOverrides });
                          }}
                          className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-right font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {calc.rateLabel}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        {fmt(calc.earnedSalary)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectRow(row)}
                          aria-label={`View daily punches for ${row.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#E54F38] hover:text-[#E54F38] cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5" /> Days
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 text-xs font-bold">
                <tr>
                  <td colSpan={2} className="px-4 py-3 text-slate-700 dark:text-slate-200">
                    TOTAL ({totals.employees} employees)
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{totals.daysWorked}</td>
                  <td className="px-4 py-3 text-right font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    {totals.missingPunches > 0 ? `${totals.missingPunches} single` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{totals.hoursWorked.toFixed(2)}h</td>
                  <td colSpan={2} className="px-4 py-3 text-right text-slate-500 font-normal">
                    {basis === 'days' ? `Daily basis (÷ ${baseDays})` : `Hourly basis (÷ ${baseDays * shiftHours} hrs)`}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#E54F38] tabular-nums whitespace-nowrap">
                    {fmt(totals.totalSalary)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {/* Day-by-day Punches Modal */}
      <Modal
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        size="lg"
        title={inspectRow ? `${inspectRow.name} — Daily Punches` : 'Daily Punches'}
        subtitle={
          inspectRow
            ? `${inspectRow.daysWorked} days worked · ${inspectRow.totalHours.toFixed(2)} total hours · ${inspectRow.missingPunches} single-punch ${inspectRow.missingPunches === 1 ? 'day' : 'days'}`
            : undefined
        }
      >
        {inspectRow && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-xs text-left min-w-[520px]">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 sticky top-0 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-3 py-2">Day</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">In (I)</th>
                  <th className="px-3 py-2">Out (O)</th>
                  <th className="px-3 py-2 text-right">Hours</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {inspectRow.days.map((d) => (
                  <tr key={d.day} className={d.status === 'Missing Punch' ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''}>
                    <td className="px-3 py-2 font-mono">{d.day}</td>
                    <td className="px-3 py-2 font-mono tabular-nums">{d.date}</td>
                    <td className="px-3 py-2 font-mono tabular-nums">{d.checkIn}</td>
                    <td className="px-3 py-2 font-mono tabular-nums">{d.checkOut}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {d.hours > 0 ? `${d.hours.toFixed(2)}h` : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {d.status === 'Complete' ? (
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">Complete</span>
                      ) : d.status === 'Missing Punch' ? (
                        <span className="font-semibold text-amber-700 dark:text-amber-400">Single Punch</span>
                      ) : (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">Absent</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
