import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type {
  HRMSState,
  Employee,
  Announcement,
  LeaveRequest,
  Candidate,
  CandidateStage,
  RequestStatus,
  Ticket,
  TicketStatus,
  AssetItem,
  JobOpening,
  DashboardWidgets,
  CompanySettings,
  AttendanceRecord,
  Payslip,
  PayrollBatch,
  ProjectItem,
  Survey,
  Objective,
  Vehicle,
} from '../types/hrms';
import { INITIAL_HRMS_STATE } from '../data/seedData';
import { STORAGE_KEYS, safeReadStorage, safeWriteStorage, safeRemoveStorage } from '../utils/storage';
import { computeEmployeeMonthlyPay, monthLabelFromDate } from '../utils/hrmsLogic';

interface AuthSession {
  username: string;
  displayName: string;
  role: string;
  loggedInAt: string;
}

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface HRMSContextValue {
  session: AuthSession | null;
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  state: HRMSState;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;

  // Check-in session timer for My Dashboard
  checkedInAt: number | null;
  toggleCheckIn: () => void;

  // Mutations
  addEmployee: (emp: Omit<Employee, 'id' | 'badgeId'>) => Employee;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  deleteEmployee: (id: string) => void;

  addAnnouncement: (item: Omit<Announcement, 'id' | 'postedDate'>) => void;
  deleteAnnouncement: (id: string) => void;

  addLeaveRequest: (item: Omit<LeaveRequest, 'id' | 'status' | 'appliedAt'>) => void;
  updateLeaveStatus: (id: string, status: RequestStatus) => void;

  addAttendanceRecord: (item: Omit<AttendanceRecord, 'id'>) => void;
  addAttendanceRecordsBulk: (items: Omit<AttendanceRecord, 'id'>[]) => void;
  validateAttendance: (id: string) => void;

  addPayslip: (item: Omit<Payslip, 'id'>) => void;
  updatePayslipStatus: (id: string, status: Payslip['status']) => void;
  updatePayslipsBulkStatus: (ids: string[], status: Payslip['status']) => void;
  deletePayslip: (id: string) => void;
  generateBatchForEmployees: (params: {
    title: string;
    startDate: string;
    endDate: string;
    payDate: string;
    employeeIds: string[];
    status?: Payslip['status'];
  }) => PayrollBatch | null;
  updateBatchStatus: (batchId: string, status: PayrollBatch['status']) => void;
  deletePayrollBatch: (batchId: string) => void;
  createPayrollBatch: (title?: string, period?: string) => PayrollBatch | null;
  payoutPayrollBatch: (batchId: string) => void;
  payoutAllSalaries: () => void;
  updateReimbursementStatus: (id: string, status: RequestStatus) => void;
  updateAssetRequestStatus: (id: string, status: RequestStatus) => void;
  updateShiftRequestStatus: (id: string, status: RequestStatus) => void;
  updateWorkTypeRequestStatus: (id: string, status: RequestStatus) => void;

  addCandidate: (item: Omit<Candidate, 'id' | 'appliedDate'>) => void;
  moveCandidateStage: (id: string, stage: CandidateStage) => void;
  addJobOpening: (item: Omit<JobOpening, 'id' | 'filled'>) => void;

  toggleOnboardingTask: (recordId: string, taskId: string) => void;
  toggleOffboardingTask: (recordId: string, taskId: string) => void;

  addSurvey: (item: Omit<Survey, 'id' | 'responses'>) => void;
  updateObjectiveProgress: (id: string, progress: number) => void;
  addObjective: (item: Omit<Objective, 'id'>) => void;

  addProject: (item: Omit<ProjectItem, 'id' | 'loggedHours' | 'progress'>) => void;
  toggleTaskStatus: (taskId: string) => void;

  addAsset: (item: Omit<AssetItem, 'id'>) => void;

  addVehicle: (item: Omit<Vehicle, 'id'>) => void;
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;

  addTicket: (item: Omit<Ticket, 'id' | 'code' | 'createdDate' | 'comments'>) => void;
  updateTicketStatus: (id: string, status: TicketStatus) => void;
  addTicketComment: (id: string, message: string) => void;

  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  updateDashboardWidgets: (widgets: DashboardWidgets) => void;
  updateSettings: (patch: Partial<CompanySettings>) => void;
  resetDemoData: () => void;
}

const HRMSContext = createContext<HRMSContextValue | null>(null);

function mergeWithInitial(saved: Partial<HRMSState> | null): HRMSState {
  if (!saved || typeof saved !== 'object' || !Array.isArray(saved.employees)) {
    return INITIAL_HRMS_STATE;
  }
  const initialVehicleMap = new Map(INITIAL_HRMS_STATE.vehicles.map((v) => [v.id, v]));
  const mergedVehicles = Array.isArray(saved.vehicles)
    ? saved.vehicles.map((v) => {
        const seed = initialVehicleMap.get(v.id);
        return {
          ...v,
          currentLocation: v.currentLocation || seed?.currentLocation,
          locationUpdatedAt: v.locationUpdatedAt || seed?.locationUpdatedAt,
        };
      })
    : INITIAL_HRMS_STATE.vehicles;

  const initialProjectMap = new Map(INITIAL_HRMS_STATE.projects.map((p) => [p.id, p]));
  const mergedProjects = Array.isArray(saved.projects)
    ? saved.projects.map((p) => {
        const seed = initialProjectMap.get(p.id);
        return {
          ...p,
          memberIds: Array.isArray(p.memberIds) && p.memberIds.length > 0 ? p.memberIds : seed?.memberIds,
          location: p.location || seed?.location,
        };
      })
    : INITIAL_HRMS_STATE.projects;

  return {
    ...INITIAL_HRMS_STATE,
    ...saved,
    projects: mergedProjects,
    vehicles: mergedVehicles,
    payrollBatches: Array.isArray(saved.payrollBatches) ? saved.payrollBatches : INITIAL_HRMS_STATE.payrollBatches,
    settings: { ...INITIAL_HRMS_STATE.settings, ...(saved.settings ?? {}) },
    dashboardWidgets: { ...INITIAL_HRMS_STATE.dashboardWidgets, ...(saved.dashboardWidgets ?? {}) },
  };
}

export function HRMSProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => {
    const saved = safeReadStorage<AuthSession | null>(STORAGE_KEYS.AUTH, null);
    if (saved && typeof saved.username === 'string') return saved;
    return null;
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = safeReadStorage<'light' | 'dark'>(STORAGE_KEYS.THEME, 'light');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [state, setState] = useState<HRMSState>(() =>
    mergeWithInitial(safeReadStorage<Partial<HRMSState> | null>(STORAGE_KEYS.STATE, null))
  );

  const [checkedInAt, setCheckedInAt] = useState<number | null>(() => {
    return safeReadStorage<number | null>('pine_hrms_checkin_ts', null);
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    safeWriteStorage(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.STATE, state);
  }, [state]);

  useEffect(() => {
    if (checkedInAt === null) {
      safeRemoveStorage('pine_hrms_checkin_ts');
    } else {
      safeWriteStorage('pine_hrms_checkin_ts', checkedInAt);
    }
  }, [checkedInAt]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Only stores a non-sensitive session descriptor; NEVER stores passwords.
  const login = useCallback((username: string, password: string) => {
    const u = username.trim().toLowerCase();
    const p = password.trim();
    if (!u || !p) {
      return { ok: false, error: 'Please enter both username and password.' };
    }
    if (u === 'admin' && p === 'admin') {
      const nextSession: AuthSession = {
        username: 'admin',
        displayName: 'Ananya Sharma',
        role: 'HR Administrator',
        loggedInAt: new Date().toISOString(),
      };
      setSession(nextSession);
      safeWriteStorage(STORAGE_KEYS.AUTH, nextSession);
      notify('Signed in to Pine HRMS (local demo session).', 'info');
      return { ok: true };
    }
    return { ok: false, error: 'Invalid credentials. Use username "admin" and password "admin".' };
  }, [notify]);

  const logout = useCallback(() => {
    setSession(null);
    safeRemoveStorage(STORAGE_KEYS.AUTH);
    notify('Signed out of Pine HRMS.', 'info');
  }, [notify]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleCheckIn = useCallback(() => {
    setCheckedInAt((prev) => {
      if (prev === null) {
        notify('Checked in for today.');
        return Date.now();
      }
      notify('Checked out. Session saved locally.', 'info');
      return null;
    });
  }, [notify]);

  const addEmployee = useCallback((emp: Omit<Employee, 'id' | 'badgeId'>): Employee => {
    const nextNum = state.employees.length + 1;
    const created: Employee = {
      ...emp,
      id: `emp-${Date.now()}`,
      badgeId: `PTH${String(nextNum).padStart(4, '0')}`,
    };
    setState((prev) => ({ ...prev, employees: [created, ...prev.employees] }));
    notify(`Added employee ${created.name}.`);
    return created;
  }, [state.employees.length, notify]);

  const updateEmployee = useCallback((id: string, patch: Partial<Employee>) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    notify('Employee record updated.');
  }, [notify]);

  const deleteEmployee = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.filter((e) => e.id !== id),
    }));
    notify('Employee removed from directory.', 'info');
  }, [notify]);

  const addAnnouncement = useCallback((item: Omit<Announcement, 'id' | 'postedDate'>) => {
    const created: Announcement = {
      ...item,
      id: `ann-${Date.now()}`,
      postedDate: 'Dec 22, 2026',
    };
    setState((prev) => ({ ...prev, announcements: [created, ...prev.announcements] }));
    notify('Announcement published.');
  }, [notify]);

  const deleteAnnouncement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
    notify('Announcement removed.', 'info');
  }, [notify]);

  const addLeaveRequest = useCallback((item: Omit<LeaveRequest, 'id' | 'status' | 'appliedAt'>) => {
    const created: LeaveRequest = {
      ...item,
      id: `lv-${Date.now()}`,
      status: 'requested',
      appliedAt: '2026-12-22',
    };
    setState((prev) => ({ ...prev, leaveRequests: [created, ...prev.leaveRequests] }));
    notify('Leave request submitted.');
  }, [notify]);

  const updateLeaveStatus = useCallback((id: string, status: RequestStatus) => {
    setState((prev) => ({
      ...prev,
      leaveRequests: prev.leaveRequests.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
    notify(`Leave request ${status}.`);
  }, [notify]);

  const addAttendanceRecord = useCallback((item: Omit<AttendanceRecord, 'id'>) => {
    const created: AttendanceRecord = { ...item, id: `att-${Date.now()}` };
    setState((prev) => ({ ...prev, attendance: [created, ...prev.attendance] }));
    notify('Attendance entry logged.');
  }, [notify]);

  const addAttendanceRecordsBulk = useCallback((items: Omit<AttendanceRecord, 'id'>[]) => {
    if (items.length === 0) return;
    const base = Date.now();
    const created: AttendanceRecord[] = items.map((item, idx) => ({
      ...item,
      id: `att-${base}-${idx}`,
    }));
    setState((prev) => ({ ...prev, attendance: [...created, ...prev.attendance] }));
    notify(`Imported ${created.length} attendance ${created.length === 1 ? 'record' : 'records'}.`);
  }, [notify]);

  const validateAttendance = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      attendance: prev.attendance.map((a) => (a.id === id ? { ...a, validated: true } : a)),
    }));
    notify('Attendance record validated.');
  }, [notify]);

  const addPayslip = useCallback((item: Omit<Payslip, 'id'>) => {
    const created: Payslip = { ...item, id: `pay-${Date.now()}` };
    setState((prev) => ({ ...prev, payslips: [created, ...prev.payslips] }));
    notify('Payslip generated.');
  }, [notify]);

  const updatePayslipStatus = useCallback((id: string, status: Payslip['status']) => {
    setState((prev) => {
      const updatedPayslips = prev.payslips.map((p) => (p.id === id ? { ...p, status } : p));
      const updatedBatches = prev.payrollBatches.map((batch) => {
        const items = batch.payslipIds
          .map((pid) => updatedPayslips.find((p) => p.id === pid))
          .filter((p): p is Payslip => Boolean(p));
        if (items.length === 0) return batch;
        const allPaid = items.every((p) => p.status === 'Paid');
        if (allPaid) return { ...batch, status: 'Paid' as const, paidDate: batch.paidDate || '2026-12-22' };
        const allConfirmed = items.every((p) => p.status === 'Confirmed' || p.status === 'Approved' || p.status === 'Paid');
        if (allConfirmed) return { ...batch, status: 'Confirmed' as const };
        const anyReview = items.some((p) => p.status === 'Review Ongoing' || p.status === 'Pending' || p.status === 'Confirmed' || p.status === 'Approved' || p.status === 'Paid');
        return anyReview ? { ...batch, status: 'Review Ongoing' as const } : { ...batch, status: 'Draft' as const };
      });
      return { ...prev, payslips: updatedPayslips, payrollBatches: updatedBatches };
    });
    notify(`Payslip marked as ${status}.`);
  }, [notify]);

  const updatePayslipsBulkStatus = useCallback((ids: string[], status: Payslip['status']) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    setState((prev) => {
      const updatedPayslips = prev.payslips.map((p) => (idSet.has(p.id) ? { ...p, status } : p));
      const updatedBatches = prev.payrollBatches.map((batch) => {
        const items = batch.payslipIds
          .map((pid) => updatedPayslips.find((p) => p.id === pid))
          .filter((p): p is Payslip => Boolean(p));
        if (items.length === 0) return batch;
        const allPaid = items.every((p) => p.status === 'Paid');
        if (allPaid) return { ...batch, status: 'Paid' as const, paidDate: batch.paidDate || '2026-12-22' };
        const allConfirmed = items.every((p) => p.status === 'Confirmed' || p.status === 'Approved' || p.status === 'Paid');
        if (allConfirmed) return { ...batch, status: 'Confirmed' as const };
        const anyReview = items.some((p) => p.status === 'Review Ongoing' || p.status === 'Pending' || p.status === 'Confirmed' || p.status === 'Approved' || p.status === 'Paid');
        return anyReview ? { ...batch, status: 'Review Ongoing' as const } : { ...batch, status: 'Draft' as const };
      });
      return { ...prev, payslips: updatedPayslips, payrollBatches: updatedBatches };
    });
    notify(`Updated ${ids.length} ${ids.length === 1 ? 'payslip' : 'payslips'} to ${status}.`);
  }, [notify]);

  const deletePayslip = useCallback((id: string) => {
    setState((prev) => {
      const updatedPayslips = prev.payslips.filter((p) => p.id !== id);
      const updatedBatches = prev.payrollBatches
        .map((batch) => {
          if (!batch.payslipIds.includes(id)) return batch;
          const nextIds = batch.payslipIds.filter((pid) => pid !== id);
          if (nextIds.length === 0) return null;
          const items = nextIds
            .map((pid) => updatedPayslips.find((p) => p.id === pid))
            .filter((p): p is Payslip => Boolean(p));
          const grossAmount = items.reduce((s, p) => s + p.basic + p.allowances, 0);
          const deductionsAmount = items.reduce((s, p) => s + p.deductions, 0);
          const totalAmount = items.reduce((s, p) => s + p.netPay, 0);
          return { ...batch, payslipIds: nextIds, grossAmount, deductionsAmount, totalAmount };
        })
        .filter((b): b is PayrollBatch => Boolean(b));
      return { ...prev, payslips: updatedPayslips, payrollBatches: updatedBatches };
    });
    notify('Payslip removed.', 'info');
  }, [notify]);

  const generateBatchForEmployees = useCallback(
    (params: {
      title: string;
      startDate: string;
      endDate: string;
      payDate: string;
      employeeIds: string[];
      status?: Payslip['status'];
    }): PayrollBatch | null => {
      const selected = state.employees.filter((e) => params.employeeIds.includes(e.id));
      if (selected.length === 0) {
        notify('Please select at least one employee.', 'error');
        return null;
      }
      const batchId = `bat-${Date.now()}`;
      const seq = String(state.payrollBatches.length + 1).padStart(2, '0');
      const monthLabel = monthLabelFromDate(params.startDate);
      const initialStatus: Payslip['status'] = params.status ?? 'Draft';

      const newPayslips: Payslip[] = selected.map((emp, idx) => {
        const pay = computeEmployeeMonthlyPay(emp);
        return {
          id: `pay-${Date.now()}-${idx}`,
          employeeId: emp.id,
          month: monthLabel,
          startDate: params.startDate,
          endDate: params.endDate,
          basic: pay.basic,
          allowances: pay.allowances,
          deductions: pay.deductions,
          netPay: pay.netPay,
          status: initialStatus,
          issuedDate: '2026-12-22',
          batchId,
        };
      });

      const grossAmount = newPayslips.reduce((s, p) => s + p.basic + p.allowances, 0);
      const deductionsAmount = newPayslips.reduce((s, p) => s + p.deductions, 0);
      const totalAmount = newPayslips.reduce((s, p) => s + p.netPay, 0);

      const batch: PayrollBatch = {
        id: batchId,
        code: `BAT-${params.startDate.slice(0, 7)}-${seq}`,
        title: params.title.trim() || monthLabel,
        period: monthLabel,
        startDate: params.startDate,
        endDate: params.endDate,
        payDate: params.payDate,
        runBy: session?.username || 'admin',
        payslipIds: newPayslips.map((p) => p.id),
        grossAmount,
        deductionsAmount,
        totalAmount,
        status: initialStatus === 'Paid' ? 'Paid' : initialStatus === 'Confirmed' ? 'Confirmed' : initialStatus === 'Review Ongoing' ? 'Review Ongoing' : 'Draft',
        createdDate: '2026-12-22',
        paidDate: initialStatus === 'Paid' ? '2026-12-22' : undefined,
      };

      setState((prev) => ({
        ...prev,
        payslips: [...newPayslips, ...prev.payslips],
        payrollBatches: [batch, ...prev.payrollBatches],
      }));
      notify(`Generated batch "${batch.title}" with ${newPayslips.length} ${newPayslips.length === 1 ? 'employee' : 'employees'}.`);
      return batch;
    },
    [state.employees, state.payrollBatches.length, session?.username, notify]
  );

  const updateBatchStatus = useCallback((batchId: string, status: PayrollBatch['status']) => {
    const target = state.payrollBatches.find((b) => b.id === batchId);
    if (!target) return;
    const idSet = new Set(target.payslipIds);
    const slipStatus: Payslip['status'] =
      status === 'Paid'
        ? 'Paid'
        : status === 'Confirmed'
          ? 'Confirmed'
          : status === 'Review Ongoing'
            ? 'Review Ongoing'
            : 'Draft';

    setState((prev) => ({
      ...prev,
      payslips: prev.payslips.map((p) => (idSet.has(p.id) ? { ...p, status: slipStatus } : p)),
      payrollBatches: prev.payrollBatches.map((b) =>
        b.id === batchId
          ? { ...b, status, paidDate: status === 'Paid' ? '2026-12-22' : b.paidDate }
          : b
      ),
    }));
    notify(
      status === 'Paid'
        ? `Paid all ${target.payslipIds.length} salaries in ${target.title}.`
        : `${target.title} moved to ${status}.`
    );
  }, [state.payrollBatches, notify]);

  const deletePayrollBatch = useCallback((batchId: string) => {
    const target = state.payrollBatches.find((b) => b.id === batchId);
    if (!target) return;
    const idSet = new Set(target.payslipIds);
    setState((prev) => ({
      ...prev,
      payslips: prev.payslips.filter((p) => !idSet.has(p.id)),
      payrollBatches: prev.payrollBatches.filter((b) => b.id !== batchId),
    }));
    notify(`Deleted batch "${target.title}".`, 'info');
  }, [state.payrollBatches, notify]);

  const createPayrollBatch = useCallback((title?: string, period?: string): PayrollBatch | null => {
    const approvedUnbatched = state.payslips.filter((p) => p.status === 'Approved' && !p.batchId);
    if (approvedUnbatched.length === 0) {
      notify('No approved unbatched payslips available to batch.', 'info');
      return null;
    }

    const batchSeq = String(state.payrollBatches.length + 1).padStart(2, '0');
    const batchId = `bat-${Date.now()}`;
    const batchPeriod = period?.trim() || approvedUnbatched[0].month || 'December 2026';
    const totalAmount = approvedUnbatched.reduce((sum, p) => sum + p.netPay, 0);
    const ids = approvedUnbatched.map((p) => p.id);

    const created: PayrollBatch = {
      id: batchId,
      code: `BAT-2026-12-${batchSeq}`,
      title: title?.trim() || `Approved Salaries Batch #${state.payrollBatches.length + 1}`,
      period: batchPeriod,
      payslipIds: ids,
      totalAmount,
      status: 'Batched',
      createdDate: '2026-12-22',
    };

    const idSet = new Set(ids);
    setState((prev) => ({
      ...prev,
      payslips: prev.payslips.map((p) => (idSet.has(p.id) ? { ...p, batchId } : p)),
      payrollBatches: [created, ...prev.payrollBatches],
    }));

    notify(`Created ${created.code} with ${created.payslipIds.length} approved ${created.payslipIds.length === 1 ? 'payslip' : 'payslips'}.`);
    return created;
  }, [state.payslips, state.payrollBatches.length, notify]);

  const payoutPayrollBatch = useCallback((batchId: string) => {
    const target = state.payrollBatches.find((b) => b.id === batchId);
    if (!target) return;
    const idSet = new Set(target.payslipIds);
    const count = target.payslipIds.length;
    setState((prev) => ({
      ...prev,
      payslips: prev.payslips.map((p) => (idSet.has(p.id) ? { ...p, status: 'Paid' as const } : p)),
      payrollBatches: prev.payrollBatches.map((b) =>
        b.id === batchId ? { ...b, status: 'Paid' as const, paidDate: '2026-12-22' } : b
      ),
    }));
    notify(`Paid out ${target.code} (${count} ${count === 1 ? 'salary' : 'salaries'} marked Paid).`);
  }, [state.payrollBatches, notify]);

  const payoutAllSalaries = useCallback(() => {
    const unpaidCount = state.payslips.filter((p) => p.status !== 'Paid').length;
    if (unpaidCount === 0) {
      notify('All salaries are already marked as Paid.', 'info');
      return;
    }
    setState((prev) => ({
      ...prev,
      payslips: prev.payslips.map((p) => (p.status === 'Paid' ? p : { ...p, status: 'Paid' as const })),
      payrollBatches: prev.payrollBatches.map((b) =>
        b.status === 'Paid' ? b : { ...b, status: 'Paid' as const, paidDate: '2026-12-22' }
      ),
    }));
    notify(`All ${unpaidCount} remaining ${unpaidCount === 1 ? 'salary' : 'salaries'} paid out.`);
  }, [state.payslips, notify]);

  const updateReimbursementStatus = useCallback((id: string, status: RequestStatus) => {
    setState((prev) => ({
      ...prev,
      reimbursements: prev.reimbursements.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
    notify(`Reimbursement ${status}.`);
  }, [notify]);

  const updateAssetRequestStatus = useCallback((id: string, status: RequestStatus) => {
    setState((prev) => ({
      ...prev,
      assetRequests: prev.assetRequests.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
    notify(`Asset request ${status}.`);
  }, [notify]);

  const updateShiftRequestStatus = useCallback((id: string, status: RequestStatus) => {
    setState((prev) => ({
      ...prev,
      shiftRequests: prev.shiftRequests.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
    notify(`Shift request ${status}.`);
  }, [notify]);

  const updateWorkTypeRequestStatus = useCallback((id: string, status: RequestStatus) => {
    setState((prev) => ({
      ...prev,
      workTypeRequests: prev.workTypeRequests.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
    notify(`Work type request ${status}.`);
  }, [notify]);

  const addCandidate = useCallback((item: Omit<Candidate, 'id' | 'appliedDate'>) => {
    const created: Candidate = {
      ...item,
      id: `cand-${Date.now()}`,
      appliedDate: '2026-12-22',
    };
    setState((prev) => ({ ...prev, candidates: [created, ...prev.candidates] }));
    notify(`Added candidate ${created.name}.`);
  }, [notify]);

  const moveCandidateStage = useCallback((id: string, stage: CandidateStage) => {
    setState((prev) => ({
      ...prev,
      candidates: prev.candidates.map((c) => (c.id === id ? { ...c, stage } : c)),
    }));
    notify(`Candidate moved to ${stage}.`);
  }, [notify]);

  const addJobOpening = useCallback((item: Omit<JobOpening, 'id' | 'filled'>) => {
    const created: JobOpening = { ...item, id: `job-${Date.now()}`, filled: 0 };
    setState((prev) => ({ ...prev, jobs: [...prev.jobs, created] }));
    notify(`Created job opening: ${created.title}.`);
  }, [notify]);

  const toggleOnboardingTask = useCallback((recordId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      onboarding: prev.onboarding.map((rec) =>
        rec.id === recordId
          ? {
              ...rec,
              tasks: rec.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
            }
          : rec
      ),
    }));
  }, []);

  const toggleOffboardingTask = useCallback((recordId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      offboarding: prev.offboarding.map((rec) =>
        rec.id === recordId
          ? {
              ...rec,
              clearance: rec.clearance.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
            }
          : rec
      ),
    }));
  }, []);

  const addSurvey = useCallback((item: Omit<Survey, 'id' | 'responses'>) => {
    const created: Survey = { ...item, id: `srv-${Date.now()}`, responses: 0 };
    setState((prev) => ({ ...prev, surveys: [created, ...prev.surveys] }));
    notify('Survey created.');
  }, [notify]);

  const updateObjectiveProgress = useCallback((id: string, progress: number) => {
    const clamped = Math.max(0, Math.min(100, progress));
    setState((prev) => ({
      ...prev,
      objectives: prev.objectives.map((o) =>
        o.id === id
          ? {
              ...o,
              progress: clamped,
              status: clamped >= 100 ? 'Completed' : clamped >= 60 ? 'On Track' : clamped >= 40 ? 'At Risk' : 'Behind',
            }
          : o
      ),
    }));
  }, []);

  const addObjective = useCallback((item: Omit<Objective, 'id'>) => {
    const created: Objective = { ...item, id: `obj-${Date.now()}` };
    setState((prev) => ({ ...prev, objectives: [created, ...prev.objectives] }));
    notify('Objective added.');
  }, [notify]);

  const addProject = useCallback((item: Omit<ProjectItem, 'id' | 'loggedHours' | 'progress'>) => {
    const created: ProjectItem = { ...item, id: `prj-${Date.now()}`, loggedHours: 0, progress: 0 };
    setState((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
    notify(`Project "${created.name}" created.`);
  }, [notify]);

  const toggleTaskStatus = useCallback((taskId: string) => {
    const order: ('To Do' | 'In Progress' | 'Review' | 'Done')[] = ['To Do', 'In Progress', 'Review', 'Done'];
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextIdx = (order.indexOf(t.status) + 1) % order.length;
        return { ...t, status: order[nextIdx] };
      }),
    }));
  }, []);

  const addAsset = useCallback((item: Omit<AssetItem, 'id'>) => {
    const created: AssetItem = { ...item, id: `ast-${Date.now()}` };
    setState((prev) => ({ ...prev, assets: [created, ...prev.assets] }));
    notify(`Asset ${created.tag} registered.`);
  }, [notify]);

  const addVehicle = useCallback((item: Omit<Vehicle, 'id'>) => {
    const created: Vehicle = { ...item, id: `veh-${Date.now()}` };
    setState((prev) => ({ ...prev, vehicles: [created, ...prev.vehicles] }));
    notify(`Vehicle ${created.registrationNumber} added.`);
  }, [notify]);

  const updateVehicle = useCallback((id: string, patch: Partial<Vehicle>) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
    notify('Vehicle & compliance details updated.');
  }, [notify]);

  const deleteVehicle = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== id),
    }));
    notify('Vehicle removed from fleet.', 'info');
  }, [notify]);

  const addTicket = useCallback((item: Omit<Ticket, 'id' | 'code' | 'createdDate' | 'comments'>) => {
    const num = 60 + state.tickets.length;
    const prefix = item.department.slice(0, 3).toUpperCase();
    const created: Ticket = {
      ...item,
      id: String(num),
      code: `${prefix}-0${num}`,
      createdDate: '2026-12-22',
      comments: [],
    };
    setState((prev) => ({ ...prev, tickets: [created, ...prev.tickets] }));
    notify(`Ticket ${created.code} created.`);
  }, [state.tickets.length, notify]);

  const updateTicketStatus = useCallback((id: string, status: TicketStatus) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
    notify(`Ticket status updated to ${status}.`);
  }, [notify]);

  const addTicketComment = useCallback((id: string, message: string) => {
    if (!message.trim()) return;
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === id
          ? {
              ...t,
              comments: [
                ...t.comments,
                {
                  id: `cm-${Date.now()}`,
                  authorName: session?.displayName ?? 'Ananya Sharma',
                  message: message.trim(),
                  createdAt: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
                },
              ],
            }
          : t
      ),
    }));
    notify('Comment posted.');
  }, [session?.displayName, notify]);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const clearNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
    notify('Notifications cleared.', 'info');
  }, [notify]);

  const updateDashboardWidgets = useCallback((widgets: DashboardWidgets) => {
    setState((prev) => ({ ...prev, dashboardWidgets: widgets }));
    notify('Dashboard layout saved.');
  }, [notify]);

  const updateSettings = useCallback((patch: Partial<CompanySettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    notify('System preferences saved.');
  }, [notify]);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_HRMS_STATE);
    safeRemoveStorage(STORAGE_KEYS.STATE);
    notify('Demo workspace reset to defaults.', 'info');
  }, [notify]);

  return (
    <HRMSContext.Provider
      value={{
        session,
        login,
        logout,
        theme,
        toggleTheme,
        state,
        toasts,
        dismissToast,
        notify,
        checkedInAt,
        toggleCheckIn,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        addAnnouncement,
        deleteAnnouncement,
        addLeaveRequest,
        updateLeaveStatus,
        addAttendanceRecord,
        addAttendanceRecordsBulk,
        validateAttendance,
        addPayslip,
        updatePayslipStatus,
        updatePayslipsBulkStatus,
        deletePayslip,
        generateBatchForEmployees,
        updateBatchStatus,
        deletePayrollBatch,
        createPayrollBatch,
        payoutPayrollBatch,
        payoutAllSalaries,
        updateReimbursementStatus,
        updateAssetRequestStatus,
        updateShiftRequestStatus,
        updateWorkTypeRequestStatus,
        addCandidate,
        moveCandidateStage,
        addJobOpening,
        toggleOnboardingTask,
        toggleOffboardingTask,
        addSurvey,
        updateObjectiveProgress,
        addObjective,
        addProject,
        toggleTaskStatus,
        addAsset,
        addVehicle,
        updateVehicle,
        deleteVehicle,
        addTicket,
        updateTicketStatus,
        addTicketComment,
        markAllNotificationsRead,
        clearNotifications,
        updateDashboardWidgets,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </HRMSContext.Provider>
  );
}

export function useHRMS() {
  const ctx = useContext(HRMSContext);
  if (!ctx) throw new Error('useHRMS must be used within HRMSProvider');
  return ctx;
}
