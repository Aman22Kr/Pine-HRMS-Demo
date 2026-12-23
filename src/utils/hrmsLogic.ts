import type {
  Employee,
  LeaveRequest,
  Ticket,
  AssetRequest,
  ShiftRequest,
  WorkTypeRequest,
  Reimbursement,
  AttendanceRecord,
  AttendanceStatus,
  Payslip,
  ShiftType,
  Vehicle,
} from '../types/hrms';

export const DEMO_TODAY = '2026-12-22';

export interface EmployeeFilterOptions {
  search?: string;
  department?: string;
  shift?: string;
  status?: 'All' | 'Active' | 'Inactive';
  onlineOnly?: boolean;
  checkedInOnly?: boolean;
  onLeaveOnly?: boolean;
  notCheckedInOnly?: boolean;
  sortBy?: 'name' | 'department' | 'hireDate' | 'salary';
  sortDir?: 'asc' | 'desc';
}

export function filterAndSortEmployees(
  employees: Employee[],
  options: EmployeeFilterOptions
): Employee[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const dept = options.department ?? 'All';
  const shift = options.shift ?? 'All';
  const status = options.status ?? 'All';

  const filtered = employees.filter((emp) => {
    if (status !== 'All' && emp.status !== status) return false;
    if (dept !== 'All' && emp.department !== dept) return false;
    if (shift !== 'All' && emp.shift !== shift) return false;
    if (options.onlineOnly && !emp.online) return false;
    if (options.checkedInOnly && !emp.checkedInToday) return false;
    if (options.onLeaveOnly && !emp.onLeaveToday) return false;
    if (options.notCheckedInOnly && (emp.checkedInToday || emp.onLeaveToday)) return false;

    if (query) {
      const hay = `${emp.name} ${emp.badgeId} ${emp.email} ${emp.department} ${emp.role} ${emp.location}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const sortBy = options.sortBy ?? 'name';
  const sortDir = options.sortDir ?? 'asc';
  const multiplier = sortDir === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    if (sortBy === 'salary') return (a.salary - b.salary) * multiplier;
    return String(a[sortBy]).localeCompare(String(b[sortBy])) * multiplier;
  });
}

export interface DashboardKPIs {
  totalEmployees: number;
  hiredThisMonth: number;
  checkedInToday: number;
  notCheckedInToday: number;
  noShiftAssigned: number;
  onLeaveToday: number;
}

export function computeDashboardKPIs(employees: Employee[], referenceDate = DEMO_TODAY): DashboardKPIs {
  const active = employees.filter((e) => e.status === 'Active');
  const monthPrefix = referenceDate.slice(0, 7);
  const hiredThisMonth = active.filter((e) => e.hireDate.startsWith(monthPrefix)).length;
  const checkedInToday = active.filter((e) => e.checkedInToday && !e.onLeaveToday).length;
  const onLeaveToday = active.filter((e) => e.onLeaveToday).length;
  const noShiftAssigned = active.filter((e) => !e.shiftAssigned).length;
  const notCheckedInToday = active.filter((e) => !e.checkedInToday && !e.onLeaveToday && !e.shiftAssigned).length
    || Math.max(0, active.length - checkedInToday - onLeaveToday - noShiftAssigned);

  return {
    totalEmployees: active.length,
    hiredThisMonth,
    checkedInToday,
    notCheckedInToday: active.filter((e) => !e.checkedInToday && !e.onLeaveToday).length,
    noShiftAssigned,
    onLeaveToday,
  };
}

export function computeDepartmentHeadcount(employees: Employee[]): { name: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const emp of employees) {
    if (emp.status !== 'Active') continue;
    counts.set(emp.department, (counts.get(emp.department) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function computeGenderDistribution(
  employees: Employee[],
  department = 'All'
): { name: string; value: number }[] {
  const counts: Record<string, number> = { Female: 0, Male: 0, 'Not Specified': 0 };
  for (const emp of employees) {
    if (emp.status !== 'Active') continue;
    if (department !== 'All' && emp.department !== department) continue;
    counts[emp.gender] = (counts[emp.gender] ?? 0) + 1;
  }
  return Object.entries(counts)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({ name, value }));
}

export function computeTurnoverRate(exitsLastSixMonths: number, activeEmployees: number): number {
  if (activeEmployees <= 0) return 0;
  return Math.round((exitsLastSixMonths / activeEmployees) * 1000) / 10;
}

export function getDaysOverdue(deadline: string, referenceDate = DEMO_TODAY): number {
  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  const dueMs = Date.parse(`${deadline}T00:00:00Z`);
  if (Number.isNaN(refMs) || Number.isNaN(dueMs)) return 0;
  const diffDays = Math.floor((refMs - dueMs) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

export function getOverdueTickets(tickets: Ticket[], referenceDate = DEMO_TODAY): (Ticket & { daysOverdue: number })[] {
  return tickets
    .filter((t) => t.status !== 'Closed')
    .map((t) => ({ ...t, daysOverdue: getDaysOverdue(t.deadline, referenceDate) }))
    .filter((t) => t.daysOverdue > 0)
    .sort((a, b) => b.daysOverdue - a.daysOverdue);
}

export function countPendingApprovals(params: {
  leaveRequests: LeaveRequest[];
  attendance: AttendanceRecord[];
  assetRequests: AssetRequest[];
  shiftRequests: ShiftRequest[];
  workTypeRequests: WorkTypeRequest[];
  reimbursements: Reimbursement[];
}) {
  const leave = params.leaveRequests.filter((r) => r.status === 'requested').length;
  const attendance = params.attendance.filter((a) => !a.validated).length;
  const assets = params.assetRequests.filter((r) => r.status === 'requested').length;
  const shift = params.shiftRequests.filter((r) => r.status === 'requested').length;
  const workType = params.workTypeRequests.filter((r) => r.status === 'requested').length;
  const reimbursements = params.reimbursements.filter((r) => r.status === 'requested').length;
  return {
    leave,
    attendance,
    assets,
    shift,
    workType,
    reimbursements,
    total: leave + attendance + assets + shift + workType + reimbursements,
  };
}

export function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCSV(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  return [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ].join('\n');
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return currency === 'INR'
      ? `₹${Math.round(amount).toLocaleString('en-IN')}`
      : `$${Math.round(amount).toLocaleString('en-US')}`;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export type ComplianceStatus = 'Valid' | 'Expiring Soon' | 'Expired';

export function getComplianceStatus(
  expiryDate: string,
  referenceDate = DEMO_TODAY,
  warnDays = 30
): ComplianceStatus {
  if (!expiryDate) return 'Expired';
  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  const expMs = Date.parse(`${expiryDate}T00:00:00Z`);
  if (Number.isNaN(refMs) || Number.isNaN(expMs)) return 'Expired';
  const diffDays = Math.floor((expMs - refMs) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Expired';
  if (diffDays <= warnDays) return 'Expiring Soon';
  return 'Valid';
}

export function computeVehicleStats(vehicles: Vehicle[], referenceDate = DEMO_TODAY) {
  let active = 0;
  let maintenance = 0;
  let pucAttention = 0;
  let insuranceAttention = 0;

  for (const v of vehicles) {
    if (v.status === 'Active') active++;
    if (v.status === 'Maintenance') maintenance++;
    if (getComplianceStatus(v.pucExpiryDate, referenceDate) !== 'Valid') pucAttention++;
    if (getComplianceStatus(v.insuranceExpiryDate, referenceDate) !== 'Valid') insuranceAttention++;
  }

  return {
    total: vehicles.length,
    active,
    maintenance,
    pucAttention,
    insuranceAttention,
  };
}

export function getDaysDelta(dateStr: string, referenceDate = DEMO_TODAY): number | null {
  if (!dateStr) return null;
  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  const expMs = Date.parse(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(refMs) || Number.isNaN(expMs)) return null;
  return Math.floor((expMs - refMs) / (1000 * 60 * 60 * 24));
}

export function isEsicEligible(emp: Employee): boolean {
  if (emp.esicNumber && emp.esicNumber !== 'Not Applicable') return true;
  const monthlyWage = emp.wage ?? Math.round((Number(emp.salary) || 0) / 12);
  return monthlyWage > 0 && monthlyWage / WORKING_DAYS_PER_MONTH <= ESIC_DAILY_WAGE_LIMIT;
}

export interface PfEsicSummary {
  totalActive: number;
  pfSubmitted: number;
  pfPending: number;
  esicApplicable: number;
  esicSubmitted: number;
  esicPending: number;
  totalPendingEmployees: number;
}

export function computePfEsicSummary(employees: Employee[]): PfEsicSummary {
  const active = employees.filter((e) => e.status === 'Active');
  let pfSubmitted = 0;
  let pfPending = 0;
  let esicApplicable = 0;
  let esicSubmitted = 0;
  let esicPending = 0;
  let totalPendingEmployees = 0;

  for (const emp of active) {
    const pfDone = emp.pfSubmitted ?? Boolean(emp.pfNumber && emp.aadhaarOtpAccepted !== false);
    if (pfDone) pfSubmitted++;
    else pfPending++;

    const eligible = isEsicEligible(emp);
    let esicDone = true;
    if (eligible) {
      esicApplicable++;
      esicDone = emp.esicSubmitted ?? false;
      if (esicDone) esicSubmitted++;
      else esicPending++;
    }

    if (!pfDone || (eligible && !esicDone)) {
      totalPendingEmployees++;
    }
  }

  return {
    totalActive: active.length,
    pfSubmitted,
    pfPending,
    esicApplicable,
    esicSubmitted,
    esicPending,
    totalPendingEmployees,
  };
}

export interface ParsedAttendanceImportResult {
  records: Omit<AttendanceRecord, 'id'>[];
  errors: { row: number; message: string }[];
}

function normalizeHeaderKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function pickField(row: Record<string, unknown>, aliases: string[]): unknown {
  const entries = Object.entries(row);
  for (const alias of aliases) {
    for (const [k, v] of entries) {
      if (normalizeHeaderKey(k) === alias && v !== undefined && v !== null && String(v).trim() !== '') {
        return v;
      }
    }
  }
  return undefined;
}

function excelSerialToDate(serial: number): string {
  const utcDays = Math.floor(serial - 25569);
  const d = new Date(utcDays * 86400 * 1000);
  if (Number.isNaN(d.getTime())) return DEMO_TODAY;
  return d.toISOString().slice(0, 10);
}

function normalizeDateValue(raw: unknown): string {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000) {
    return excelSerialToDate(raw);
  }
  const str = String(raw ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = Date.parse(str);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10);
  }
  return str;
}

function normalizeTimeValue(raw: unknown, fallback: string): string {
  if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return `${String(raw.getUTCHours()).padStart(2, '0')}:${String(raw.getUTCMinutes()).padStart(2, '0')}`;
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw < 1) {
    const totalMinutes = Math.round(raw * 24 * 60);
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const str = String(raw).trim();
  const hhmm = str.match(/^(\d{1,2}):(\d{2})/);
  if (hhmm) {
    return `${hhmm[1].padStart(2, '0')}:${hhmm[2]}`;
  }
  return fallback;
}

export function calculateWorkedHours(checkIn: string, checkOut: string): number {
  const mIn = checkIn.match(/^(\d{1,2}):(\d{2})$/);
  const mOut = checkOut.match(/^(\d{1,2}):(\d{2})$/);
  if (!mIn || !mOut) return 0;
  const startMin = Number(mIn[1]) * 60 + Number(mIn[2]);
  let endMin = Number(mOut[1]) * 60 + Number(mOut[2]);
  if (endMin < startMin) endMin += 24 * 60;
  return Math.round(((endMin - startMin) / 60) * 10) / 10;
}

function normalizeAttendanceStatus(raw: unknown): AttendanceStatus {
  const norm = String(raw ?? '').trim().toLowerCase();
  if (norm.includes('late')) return 'Late Arrival';
  if (norm.includes('early')) return 'Early Departure';
  if (norm.includes('absent')) return 'Absent';
  return 'On Time';
}

function normalizeShift(raw: unknown, fallback: ShiftType): ShiftType {
  const norm = String(raw ?? '').trim().toLowerCase();
  if (norm.includes('morning')) return 'Morning Shift';
  if (norm.includes('evening')) return 'Evening Shift';
  if (norm.includes('night')) return 'Night Shift';
  if (norm.includes('regular')) return 'Regular Shift';
  return fallback;
}

export function parseAttendanceImportRows(
  rawRows: Record<string, unknown>[],
  employees: Employee[]
): ParsedAttendanceImportResult {
  const records: Omit<AttendanceRecord, 'id'>[] = [];
  const errors: { row: number; message: string }[] = [];

  rawRows.forEach((row, idx) => {
    const rowNum = idx + 2; // 1-indexed header row + 1
    const hasAnyValue = Object.values(row).some((v) => v !== undefined && v !== null && String(v).trim() !== '');
    if (!hasAnyValue) return;

    const empRaw = pickField(row, [
      'badgeid',
      'badge',
      'employeeid',
      'empid',
      'email',
      'employeename',
      'employee',
      'name',
    ]);
    if (empRaw === undefined) {
      errors.push({ row: rowNum, message: 'Missing employee identifier (badge ID, email, or name).' });
      return;
    }

    const token = String(empRaw).trim().toLowerCase();
    const employee = employees.find(
      (e) =>
        e.id.toLowerCase() === token ||
        e.badgeId.toLowerCase() === token ||
        e.email.toLowerCase() === token ||
        e.name.toLowerCase() === token
    );

    if (!employee) {
      errors.push({ row: rowNum, message: `Employee "${String(empRaw).trim()}" not found.` });
      return;
    }

    const dateRaw = pickField(row, ['date', 'attendancedate', 'workdate']);
    const date = dateRaw !== undefined ? normalizeDateValue(dateRaw) : DEMO_TODAY;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      errors.push({ row: rowNum, message: `Invalid date "${String(dateRaw)}". Use YYYY-MM-DD.` });
      return;
    }

    const statusRaw = pickField(row, ['status', 'attendancestatus']);
    const status = normalizeAttendanceStatus(statusRaw);
    const checkIn = status === 'Absent' ? '--:--' : normalizeTimeValue(pickField(row, ['checkin', 'intime', 'clockin', 'in']), '09:00');
    const checkOut = status === 'Absent' ? '--:--' : normalizeTimeValue(pickField(row, ['checkout', 'outtime', 'clockout', 'out']), '17:00');

    const rawHours = pickField(row, ['workedhours', 'hours']);
    const parsedHours = rawHours !== undefined ? Number(rawHours) : Number.NaN;
    const workedHours =
      status === 'Absent'
        ? 0
        : Number.isFinite(parsedHours) && parsedHours >= 0
          ? Math.round(parsedHours * 10) / 10
          : calculateWorkedHours(checkIn, checkOut);

    const shift = normalizeShift(pickField(row, ['shift', 'shifttype']), employee.shift);
    const noteRaw = pickField(row, ['note', 'notes', 'remarks', 'comment']);

    records.push({
      employeeId: employee.id,
      date,
      checkIn,
      checkOut,
      workedHours,
      status,
      shift,
      validated: false,
      note: noteRaw !== undefined ? String(noteRaw).trim() : undefined,
    });
  });

  return { records, errors };
}

export function normalizePayrollStatus(status: string): 'Draft' | 'Review Ongoing' | 'Confirmed' | 'Paid' {
  if (status === 'Paid') return 'Paid';
  if (status === 'Confirmed' || status === 'Approved') return 'Confirmed';
  if (status === 'Review Ongoing' || status === 'Pending') return 'Review Ongoing';
  return 'Draft';
}

export function computeEmployeeMonthlyPay(emp: Employee) {
  const annual = Math.max(0, Number(emp.salary) || 0);
  const monthlyGross = Math.round(annual / 12);
  const basic = Math.round(monthlyGross * 0.6);
  const baseAllowances = Math.max(0, monthlyGross - basic);

  const b = emp.benefits;
  const extraBenefits =
    (b?.hraEnabled ? Math.max(0, Number(b.hraAmount) || 0) : 0) +
    (b?.conveyanceEnabled ? Math.max(0, Number(b.conveyanceAmount) || 0) : 0) +
    (b?.messChargeEnabled ? Math.max(0, Number(b.messChargeAmount) || 0) : 0) +
    (b?.mobileEnabled ? Math.max(0, Number(b.mobileAmount) || 0) : 0);

  const allowances = baseAllowances + extraBenefits;
  const gross = basic + allowances;

  const pfBase = Math.min(gross, PF_WAGE_CEILING);
  const empPf = Math.round(pfBase * 0.12);
  const dailyWage = gross / 26;
  const empEsic = dailyWage <= ESIC_DAILY_WAGE_LIMIT ? Math.round(gross * 0.0075) : 0;

  const r = emp.recoveries;
  const recoveryTotal =
    (Number(r?.advance) || 0) +
    (Number(r?.fine) || 0) +
    (Number(r?.damage) || 0) +
    (Number(r?.other) || 0);

  const deductions = empPf + empEsic + recoveryTotal;
  const netPay = gross - deductions;

  return { basic, allowances, gross, deductions, netPay };
}

export function formatShortDate(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatPeriodRange(start?: string, end?: string, fallback?: string): string {
  if (start && end && /^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end)) {
    const [sy, sm, sd] = start.split('-').map(Number);
    const [ey, em, ed] = end.split('-').map(Number);
    const sDt = new Date(Date.UTC(sy, sm - 1, sd));
    const eDt = new Date(Date.UTC(ey, em - 1, ed));
    const sPart = sDt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const ePart = eDt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    return `${sPart} – ${ePart}`;
  }
  return fallback || '—';
}

export function monthLabelFromDate(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'December 2026';
  const [y, m] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function getBatchablePayslips(payslips: Payslip[]): Payslip[] {
  return payslips.filter((p) => (p.status === 'Approved' || p.status === 'Confirmed') && !p.batchId);
}

export function computePayrollSummary(payslips: Payslip[]) {
  let totalNet = 0;
  let paidTotal = 0;
  let approvedTotal = 0;
  let pendingOrDraftTotal = 0;
  let paidCount = 0;
  let approvedCount = 0;
  let unpaidCount = 0;

  for (const p of payslips) {
    totalNet += p.netPay;
    if (p.status === 'Paid') {
      paidTotal += p.netPay;
      paidCount++;
    } else {
      unpaidCount++;
      if (p.status === 'Approved' || p.status === 'Confirmed') {
        approvedTotal += p.netPay;
        approvedCount++;
      } else {
        pendingOrDraftTotal += p.netPay;
      }
    }
  }

  return {
    totalNet,
    paidTotal,
    approvedTotal,
    pendingOrDraftTotal,
    paidCount,
    approvedCount,
    unpaidCount,
  };
}

export const ESIC_DAILY_WAGE_LIMIT = 807.69;
export const PF_WAGE_CEILING = 25000;
export const WORKING_DAYS_PER_MONTH = 26;

export interface SocialSecurityBreakdown {
  monthlyWage: number;
  dailyWage: number;
  esicEligible: boolean;
  esicEmployee: number;
  esicEmployer: number;
  pfWageBase: number;
  pfEmployee: number;
  pfEmployer: number;
  gratuity: number;
  bonus: number;
  leaveWithWages: number;
  totalEmployee: number;
  totalEmployer: number;
}

export function computeSocialSecurity(monthlyWageInput: number): SocialSecurityBreakdown {
  const monthlyWage = Number.isFinite(monthlyWageInput) && monthlyWageInput > 0 ? monthlyWageInput : 0;
  const dailyWage = Math.round((monthlyWage / WORKING_DAYS_PER_MONTH) * 100) / 100;
  const esicEligible = monthlyWage > 0 && dailyWage <= ESIC_DAILY_WAGE_LIMIT;

  const esicEmployee = esicEligible ? Math.round(monthlyWage * 0.0075 * 100) / 100 : 0;
  const esicEmployer = esicEligible ? Math.round(monthlyWage * 0.0325 * 100) / 100 : 0;

  const pfWageBase = Math.min(monthlyWage, PF_WAGE_CEILING);
  const pfEmployee = Math.round(pfWageBase * 0.12 * 100) / 100;
  const pfEmployer = Math.round(pfWageBase * 0.13 * 100) / 100;

  const gratuity = Math.round(monthlyWage * 0.0481 * 100) / 100;
  const bonus = Math.round(monthlyWage * 0.0833 * 100) / 100;
  const leaveWithWages = Math.round(monthlyWage * 0.05 * 100) / 100;

  return {
    monthlyWage,
    dailyWage,
    esicEligible,
    esicEmployee,
    esicEmployer,
    pfWageBase,
    pfEmployee,
    pfEmployer,
    gratuity,
    bonus,
    leaveWithWages,
    totalEmployee: Math.round((esicEmployee + pfEmployee) * 100) / 100,
    totalEmployer: Math.round((esicEmployer + pfEmployer + gratuity + bonus + leaveWithWages) * 100) / 100,
  };
}
