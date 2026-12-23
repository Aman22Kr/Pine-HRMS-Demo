import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  Briefcase,
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
  LayoutDashboard,
  Plus,
  Trash2,
  Cake,
  Award,
  Car,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pencil,
  ShieldAlert,
} from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import {
  computeDashboardKPIs,
  countPendingApprovals,
  computeVehicleStats,
  computePfEsicSummary,
  getComplianceStatus,
  getDaysDelta,
  isEsicEligible,
  DEMO_TODAY,
} from '../utils/hrmsLogic';
import { BIRTHDAYS_AND_ANNIVERSARIES } from '../data/seedData';
import { Avatar, Modal, StatusText, sectionVariants, staggerContainer } from '../components/ui';
import type { DateRangePreset, DashboardWidgets, Vehicle } from '../types/hrms';

const DATE_PRESETS: { id: DateRangePreset; label: string; start: string; end: string }[] = [
  { id: 'today', label: 'Today', start: '2026-12-22', end: '2026-12-22' },
  { id: 'this_week', label: 'This Week', start: '2026-12-21', end: '2026-12-27' },
  { id: 'last_week', label: 'Last Week', start: '2026-12-14', end: '2026-12-20' },
  { id: 'this_month', label: 'This Month', start: '2026-12-01', end: '2026-12-31' },
  { id: 'last_month', label: 'Last Month', start: '2026-11-01', end: '2026-11-30' },
  { id: 'this_year', label: 'This Year', start: '2026-01-01', end: '2026-12-31' },
];

function formatDaysLabel(dateStr: string): string {
  const days = getDaysDelta(dateStr, DEMO_TODAY);
  if (days === null) return 'Not set';
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Due today';
  return `${days}d left`;
}

function CompliancePill({ label, status }: { label: string; status: 'Valid' | 'Expiring Soon' | 'Expired' }) {
  const cls =
    status === 'Valid'
      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60'
      : status === 'Expiring Soon'
        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60'
        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}>
      {status === 'Valid' ? (
        <CheckCircle2 className="h-3 w-3 shrink-0" />
      ) : (
        <AlertTriangle className="h-3 w-3 shrink-0" />
      )}
      {label}: {status === 'Valid' ? 'OK' : status === 'Expiring Soon' ? 'Expiring' : 'Expired'}
    </span>
  );
}

export function DashboardPage() {
  const {
    state,
    addAnnouncement,
    deleteAnnouncement,
    updateDashboardWidgets,
    updateEmployee,
    updateVehicle,
    notify,
  } = useHRMS();

  const [preset, setPreset] = useState<DateRangePreset>('this_month');
  const [dateStart, setDateStart] = useState('2026-12-01');
  const [dateEnd, setDateEnd] = useState('2026-12-31');
  const [projectFilter, setProjectFilter] = useState<'All' | 'Active' | 'On Hold' | 'Completed'>('All');
  const [complianceTab, setComplianceTab] = useState<'pending' | 'submitted' | 'all'>('pending');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [draftWidgets, setDraftWidgets] = useState<DashboardWidgets>(state.dashboardWidgets);
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annExpires, setAnnExpires] = useState('Jan 31');
  const [annError, setAnnError] = useState('');
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(null);

  // Quick vehicle location editor modal
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [draftLocation, setDraftLocation] = useState('');

  const employeeMap = useMemo(() => new Map(state.employees.map((e) => [e.id, e])), [state.employees]);
  const activeEmployees = useMemo(() => state.employees.filter((e) => e.status === 'Active'), [state.employees]);

  const kpis = useMemo(() => computeDashboardKPIs(state.employees), [state.employees]);
  const vehicleStats = useMemo(() => computeVehicleStats(state.vehicles, DEMO_TODAY), [state.vehicles]);
  const pfEsic = useMemo(() => computePfEsicSummary(state.employees), [state.employees]);

  const pending = useMemo(
    () =>
      countPendingApprovals({
        leaveRequests: state.leaveRequests,
        attendance: state.attendance,
        assetRequests: state.assetRequests,
        shiftRequests: state.shiftRequests,
        workTypeRequests: state.workTypeRequests,
        reimbursements: state.reimbursements,
      }),
    [state]
  );

  // Project staffing list combining leadId, memberIds, and task assignees
  const projectStaffing = useMemo(() => {
    return state.projects.map((proj) => {
      const assignedIds = new Set<string>();
      if (proj.leadId) assignedIds.add(proj.leadId);
      for (const id of proj.memberIds ?? []) assignedIds.add(id);
      const projTasks = state.tasks.filter((t) => t.projectId === proj.id);
      for (const t of projTasks) {
        if (t.assigneeId) assignedIds.add(t.assigneeId);
      }
      const members = Array.from(assignedIds)
        .map((id) => employeeMap.get(id))
        .filter((e): e is NonNullable<typeof e> => Boolean(e));
      const lead = employeeMap.get(proj.leadId);
      const fallbackLoc = proj.location || lead?.workName || lead?.location || proj.client;
      return {
        ...proj,
        displayLocation: fallbackLoc,
        lead,
        members,
        taskCount: projTasks.length,
        openTaskCount: projTasks.filter((t) => t.status !== 'Done').length,
      };
    });
  }, [state.projects, state.tasks, employeeMap]);

  const activeProjectsCount = projectStaffing.filter((p) => p.status === 'Active').length;
  const totalDeployedEmployees = useMemo(() => {
    const ids = new Set<string>();
    for (const p of projectStaffing) {
      if (p.status === 'Active') {
        for (const m of p.members) ids.add(m.id);
      }
    }
    return ids.size;
  }, [projectStaffing]);

  const filteredProjects = useMemo(() => {
    if (projectFilter === 'All') return projectStaffing;
    return projectStaffing.filter((p) => p.status === projectFilter);
  }, [projectStaffing, projectFilter]);

  // Vehicle PUC / Insurance / RC / Road Tax alerts
  const vehicleAlerts = useMemo(() => {
    const alerts: {
      id: string;
      reg: string;
      vehicle: string;
      driver: string;
      location: string;
      docType: string;
      expiryDate: string;
      daysLabel: string;
      status: 'Expiring Soon' | 'Expired';
    }[] = [];

    for (const v of state.vehicles) {
      const emp = v.assignedToId ? employeeMap.get(v.assignedToId) : undefined;
      const driver = emp?.name ?? 'Unassigned';
      const location = v.currentLocation || emp?.workName || emp?.location || 'Location not updated';
      const checks: { docType: string; expiryDate: string }[] = [
        { docType: 'PUC Certificate', expiryDate: v.pucExpiryDate },
        { docType: 'Insurance', expiryDate: v.insuranceExpiryDate },
        { docType: 'RC / Fitness', expiryDate: v.rcExpiryDate },
        { docType: 'Road Tax', expiryDate: v.roadTaxExpiryDate },
      ];
      for (const c of checks) {
        if (!c.expiryDate) continue;
        const st = getComplianceStatus(c.expiryDate, DEMO_TODAY);
        if (st !== 'Valid') {
          alerts.push({
            id: `${v.id}-${c.docType}`,
            reg: v.registrationNumber,
            vehicle: `${v.make} ${v.model}`,
            driver,
            location,
            docType: c.docType,
            expiryDate: c.expiryDate,
            daysLabel: formatDaysLabel(c.expiryDate),
            status: st,
          });
        }
      }
    }

    return alerts.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [state.vehicles, employeeMap]);

  const expiredVehicleCount = vehicleAlerts.filter((a) => a.status === 'Expired').length;
  const expiringVehicleCount = vehicleAlerts.filter((a) => a.status === 'Expiring Soon').length;

  // PF & ESIC compliance rows
  const complianceRows = useMemo(() => {
    return activeEmployees
      .map((emp) => {
        const pfDone = emp.pfSubmitted ?? Boolean(emp.pfNumber && emp.aadhaarOtpAccepted !== false);
        const esicEligible = isEsicEligible(emp);
        const esicDone = esicEligible ? (emp.esicSubmitted ?? false) : null;
        const allDone = pfDone && (!esicEligible || Boolean(esicDone));
        return {
          emp,
          pfDone,
          esicEligible,
          esicDone,
          allDone,
        };
      })
      .filter((row) => {
        if (complianceTab === 'pending') return !row.allDone;
        if (complianceTab === 'submitted') return row.allDone;
        return true;
      });
  }, [activeEmployees, complianceTab]);

  const activeAnnouncement = state.announcements.find((a) => a.id === selectedAnnId) ?? null;

  const handlePreset = (p: (typeof DATE_PRESETS)[number]) => {
    setPreset(p.id);
    setDateStart(p.start);
    setDateEnd(p.end);
  };

  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) {
      setAnnError('Please provide both a title and announcement message.');
      return;
    }
    addAnnouncement({
      title: annTitle.trim(),
      body: annBody.trim(),
      expiresDate: annExpires.trim() || 'Jan 31',
      author: 'Ananya Sharma',
      department: 'All',
    });
    setAnnTitle('');
    setAnnBody('');
    setAnnError('');
    setAnnouncementOpen(false);
  };

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle || !draftLocation.trim()) return;
    updateVehicle(editingVehicle.id, {
      currentLocation: draftLocation.trim(),
      locationUpdatedAt: 'Just now',
    });
    setEditingVehicle(null);
    setDraftLocation('');
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const w = state.dashboardWidgets;
  const showProjectStaffing = w.projectStaffing ?? true;
  const showVehicleLocations = w.vehicleLocations ?? true;
  const showPfEsicCompliance = w.pfEsicCompliance ?? true;

  const pfPct = pfEsic.totalActive > 0 ? Math.round((pfEsic.pfSubmitted / pfEsic.totalActive) * 100) : 0;
  const esicPct = pfEsic.esicApplicable > 0 ? Math.round((pfEsic.esicSubmitted / pfEsic.esicApplicable) * 100) : 100;

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Operations & Compliance Dashboard
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>Tuesday, December 22, 2026</span>
              <span aria-hidden="true">·</span>
              <span>
                Company: <strong className="font-semibold text-slate-700 dark:text-slate-200">{state.settings.companyName}</strong>
              </span>
              <button
                type="button"
                onClick={() => notify('Dashboard metrics refreshed.')}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-[#E54F38] transition-colors cursor-pointer"
                aria-label="Refresh dashboard"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/my-dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold px-3.5 py-2 transition-colors whitespace-nowrap"
            >
              <LayoutDashboard className="h-3.5 w-3.5" /> My Dashboard
            </Link>
            <button
              type="button"
              onClick={() => {
                setDraftWidgets({
                  ...state.dashboardWidgets,
                  projectStaffing: state.dashboardWidgets.projectStaffing ?? true,
                  vehicleLocations: state.dashboardWidgets.vehicleLocations ?? true,
                  pfEsicCompliance: state.dashboardWidgets.pfEsicCompliance ?? true,
                });
                setCustomizeOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#E54F38] text-xs font-semibold px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Customize
            </button>
          </div>
        </div>

        {/* Date range controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePreset(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                  preset === p.id
                    ? 'bg-[#E54F38] text-white border-[#E54F38]'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <input
              type="date"
              aria-label="Custom range start"
              value={dateStart}
              onChange={(e) => {
                setDateStart(e.target.value);
                setPreset('custom');
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 tabular-nums"
            />
            <span aria-hidden="true">→</span>
            <input
              type="date"
              aria-label="Custom range end"
              value={dateEnd}
              onChange={(e) => {
                setDateEnd(e.target.value);
                setPreset('custom');
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* KPI Row — Operations & Compliance Focus */}
      {w.kpis && (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          <motion.div variants={sectionVariants} whileHover={{ y: -3 }}>
            <Link
              to="/employees?status=Active"
              className="group relative block overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#E54F38]/50 transition-colors"
            >
              <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">Total Employees</p>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {kpis.totalEmployees}
              </p>
              <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                +{kpis.hiredThisMonth} hired this month
              </p>
              <div className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-slate-100 dark:bg-slate-800/70" />
            </Link>
          </motion.div>

          <motion.div variants={sectionVariants} whileHover={{ y: -3 }}>
            <button
              type="button"
              onClick={() => scrollToSection('project-staffing')}
              className="w-full text-left group relative block overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#E54F38]/50 transition-colors cursor-pointer"
            >
              <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Briefcase className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">Active Projects</p>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {activeProjectsCount}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {totalDeployedEmployees} employees assigned
              </p>
              <div className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-slate-100 dark:bg-slate-800/70" />
            </button>
          </motion.div>

          <motion.div variants={sectionVariants} whileHover={{ y: -3 }}>
            <Link
              to="/vehicles"
              className="group relative block overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#E54F38]/50 transition-colors"
            >
              <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Car className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">Fleet & Compliance Alerts</p>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {vehicleStats.total}
              </p>
              <p className={`mt-2 text-xs font-medium tabular-nums ${vehicleAlerts.length > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                {vehicleAlerts.length > 0
                  ? `${vehicleStats.pucAttention} PUC · ${vehicleStats.insuranceAttention} insurance due`
                  : 'All PUC & insurance valid'}
              </p>
              <div className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-slate-100 dark:bg-slate-800/70" />
            </Link>
          </motion.div>

          <motion.div variants={sectionVariants} whileHover={{ y: -3 }}>
            <button
              type="button"
              onClick={() => scrollToSection('pf-esic-compliance')}
              className="w-full text-left group relative block overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#E54F38]/50 transition-colors cursor-pointer"
            >
              <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">PF & ESIC Pending</p>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {pfEsic.totalPendingEmployees}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                PF {pfEsic.pfSubmitted}/{pfEsic.totalActive} · ESIC {pfEsic.esicSubmitted}/{pfEsic.esicApplicable} submitted
              </p>
              <div className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-slate-100 dark:bg-slate-800/70" />
            </button>
          </motion.div>
        </motion.div>
      )}

      {/* Compact Notification Strip for Expiring Vehicle Docs & PF/ESIC */}
      {(vehicleAlerts.length > 0 || pfEsic.totalPendingEmployees > 0) && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 text-[#E54F38] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">Action Required — Compliance Notifications</p>
              <p className="text-amber-800/90 dark:text-amber-300/90">
                {vehicleAlerts.length > 0 && (
                  <span>
                    <strong className="font-mono tabular-nums">{expiredVehicleCount}</strong> expired &amp;{' '}
                    <strong className="font-mono tabular-nums">{expiringVehicleCount}</strong> expiring vehicle documents (PUC / Insurance).
                  </span>
                )}
                {vehicleAlerts.length > 0 && pfEsic.totalPendingEmployees > 0 && <span className="mx-1.5">·</span>}
                {pfEsic.totalPendingEmployees > 0 && (
                  <span>
                    <strong className="font-mono tabular-nums">{pfEsic.totalPendingEmployees}</strong> employees pending PF or ESIC submission for December 2026.
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {vehicleAlerts.length > 0 && (
              <Link
                to="/vehicles"
                className="rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 px-3 py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:border-[#E54F38] transition-colors whitespace-nowrap"
              >
                Renew PUC / Insurance
              </Link>
            )}
            {pfEsic.totalPendingEmployees > 0 && (
              <button
                type="button"
                onClick={() => {
                  setComplianceTab('pending');
                  scrollToSection('pf-esic-compliance');
                }}
                className="rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Review PF / ESIC
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        {/* Left 2/3 Operations & Analytics column */}
        <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Project Staffing — Which employee is working on which project */}
          {showProjectStaffing && (
            <motion.section
              id="project-staffing"
              variants={sectionVariants}
              initial="hidden"
              animate="visible"
              className="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-20"
            >
              <div className="h-[3px] bg-gradient-to-r from-indigo-500 to-blue-500" />
              <div className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      Project Staffing
                      <span className="font-mono text-sm text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {filteredProjects.length}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Which employees are currently assigned to each project &amp; site
                    </p>
                  </div>
                  <div className="flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs self-start sm:self-auto">
                    {(['All', 'Active', 'On Hold', 'Completed'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setProjectFilter(status)}
                        className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                          projectFilter === status
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredProjects.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                    No projects match the selected filter.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                    {filteredProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-4 flex flex-col gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{proj.name}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span>{proj.client}</span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-[#E54F38]" />
                                {proj.displayLocation}
                              </span>
                            </p>
                          </div>
                          <StatusText status={proj.status} />
                        </div>

                        {/* Progress bar */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                            <span>Progress: <strong className="text-slate-800 dark:text-slate-200">{proj.progress}%</strong></span>
                            <span>Due {proj.dueDate}</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-500 transition-all"
                              style={{ width: `${Math.min(100, Math.max(0, proj.progress))}%` }}
                            />
                          </div>
                        </div>

                        {/* Assigned Employees */}
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                            Team ({proj.members.length})
                          </p>
                          {proj.members.length === 0 ? (
                            <p className="text-xs text-slate-400">No employees assigned yet.</p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {proj.members.map((m) => {
                                const isLead = m.id === proj.leadId;
                                return (
                                  <Link
                                    key={m.id}
                                    to={`/employees/${m.id}`}
                                    title={`${m.name} — ${m.role}${isLead ? ' (Project Lead)' : ''}`}
                                    className={`inline-flex items-center gap-1.5 rounded-full border pl-1 pr-2.5 py-0.5 text-xs transition-colors hover:border-[#E54F38] ${
                                      isLead
                                        ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 font-semibold'
                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                    }`}
                                  >
                                    <Avatar name={m.name} avatarKey={m.avatarKey} size="xs" />
                                    <span className="truncate max-w-[115px]">{m.name.split(' ')[0]}</span>
                                    {isLead && (
                                      <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                        Lead
                                      </span>
                                    )}
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {/* Fleet Locations & Status — Where is each vehicle right now */}
          {showVehicleLocations && (
            <motion.section
              id="fleet-locations"
              variants={sectionVariants}
              initial="hidden"
              animate="visible"
              className="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-20"
            >
              <div className="h-[3px] bg-gradient-to-r from-[#E54F38] to-amber-500" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#E54F38]" />
                      Vehicle Live Locations
                      <span className="font-mono text-sm text-[#E54F38] tabular-nums">{state.vehicles.length}</span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Current vehicle presence, assigned driver, and PUC / insurance status
                    </p>
                  </div>
                  <Link to="/vehicles" className="text-xs font-semibold text-[#E54F38] hover:underline whitespace-nowrap">
                    Open Fleet
                  </Link>
                </div>

                {state.vehicles.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-4">No vehicles registered in fleet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.vehicles.map((v) => {
                      const emp = v.assignedToId ? employeeMap.get(v.assignedToId) : undefined;
                      const locationText = v.currentLocation || emp?.workName || emp?.location || 'Location not updated';
                      const pucStatus = getComplianceStatus(v.pucExpiryDate, DEMO_TODAY);
                      const insStatus = getComplianceStatus(v.insuranceExpiryDate, DEMO_TODAY);

                      return (
                        <div key={v.id} className="py-3.5 flex flex-col gap-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-sm font-bold text-[#E54F38]">{v.registrationNumber}</span>
                                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                  {v.make} {v.model}
                                </span>
                                <StatusText status={v.status} />
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                                <span className="inline-flex items-center gap-1 font-medium text-slate-900 dark:text-slate-100">
                                  <MapPin className="h-3.5 w-3.5 text-[#E54F38] shrink-0" />
                                  {locationText}
                                </span>
                                {v.locationUpdatedAt && (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                    <Clock className="h-3 w-3" /> {v.locationUpdatedAt}
                                  </span>
                                )}
                                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  Driver: <strong className="font-medium text-slate-700 dark:text-slate-200">{emp?.name ?? 'Unassigned'}</strong>
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingVehicle(v);
                                setDraftLocation(locationText);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-[#E54F38] hover:text-[#E54F38] transition-colors cursor-pointer shrink-0 self-start"
                            >
                              <Pencil className="h-3 w-3" /> Update
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <CompliancePill label="PUC" status={pucStatus} />
                            <CompliancePill label="Insurance" status={insStatus} />
                            <span className="text-[11px] text-slate-400 font-mono tabular-nums ml-auto">
                              {v.odometerKm.toLocaleString('en-IN')} km · {v.fuelType}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {/* Employee PF & ESIC Submission Tracker */}
          {showPfEsicCompliance && (
            <motion.section
              id="pf-esic-compliance"
              variants={sectionVariants}
              initial="hidden"
              animate="visible"
              className="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-20"
            >
              <div className="h-[3px] bg-gradient-to-r from-emerald-500 to-teal-500" />
              <div className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      PF &amp; ESIC Submission Status
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      December 2026 statutory filing checklist · Click a status badge to toggle submitted
                    </p>
                  </div>
                  <div className="flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs self-start sm:self-auto">
                    {([
                      ['pending', `Pending (${pfEsic.totalPendingEmployees})`],
                      ['submitted', `Done (${pfEsic.totalActive - pfEsic.totalPendingEmployees})`],
                      ['all', `All (${pfEsic.totalActive})`],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setComplianceTab(key)}
                        className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors whitespace-nowrap ${
                          complianceTab === key
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Summary bars */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">PF Submitted</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {pfEsic.pfSubmitted}/{pfEsic.totalActive} ({pfPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pfPct}%` }} />
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">ESIC Submitted (Eligible)</span>
                      <span className="font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                        {pfEsic.esicSubmitted}/{pfEsic.esicApplicable} ({esicPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${esicPct}%` }} />
                    </div>
                  </div>
                </div>

                {/* Employee compliance table */}
                {complianceRows.length === 0 ? (
                  <p className="text-sm text-emerald-700 dark:text-emerald-400 py-5 text-center">
                    {complianceTab === 'pending'
                      ? 'All eligible employees have PF & ESIC submitted!'
                      : 'No employee records in this view.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto max-h-[340px] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px] border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold">Employee</th>
                          <th className="py-2.5 px-3 font-semibold">Department</th>
                          <th className="py-2.5 px-3 font-semibold">PF Status</th>
                          <th className="py-2.5 px-3 font-semibold">ESIC Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {complianceRows.map(({ emp, pfDone, esicEligible, esicDone }) => (
                          <tr key={emp.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="py-2.5 px-3">
                              <Link to={`/employees/${emp.id}`} className="flex items-center gap-2 min-w-0 group">
                                <Avatar name={emp.name} avatarKey={emp.avatarKey} size="xs" />
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#E54F38] truncate">
                                    {emp.name}
                                  </p>
                                  <p className="font-mono text-[10px] text-slate-400">{emp.badgeId}</p>
                                </div>
                              </Link>
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {emp.department}
                            </td>
                            <td className="py-2.5 px-3">
                              <button
                                type="button"
                                onClick={() => updateEmployee(emp.id, { pfSubmitted: !pfDone })}
                                title="Click to toggle PF submission status"
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                                  pfDone
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100'
                                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 hover:bg-rose-100'
                                }`}
                              >
                                {pfDone ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                                {pfDone ? 'Submitted' : 'Pending'}
                              </button>
                            </td>
                            <td className="py-2.5 px-3">
                              {!esicEligible ? (
                                <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                  Not Eligible
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => updateEmployee(emp.id, { esicSubmitted: !esicDone })}
                                  title="Click to toggle ESIC submission status"
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                                    esicDone
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100'
                                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 hover:bg-rose-100'
                                  }`}
                                >
                                  {esicDone ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                                  {esicDone ? 'Submitted' : 'Pending'}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Showing {complianceRows.length} active employees</span>
                  <Link to="/payroll" className="font-semibold text-[#E54F38] hover:underline">
                    Open Payroll &amp; Compliance →
                  </Link>
                </div>
              </div>
            </motion.section>
          )}

          {/* Vehicle Compliance Alerts */}
          {w.overdueTickets && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Car className="h-4 w-4 text-[#E54F38]" />
                    Vehicle Compliance Alerts
                    <span className="font-mono text-sm text-[#E54F38] tabular-nums">{vehicleAlerts.length}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {vehicleStats.total} fleet vehicles · {vehicleStats.pucAttention} PUC &amp; {vehicleStats.insuranceAttention} insurance needing attention
                  </p>
                </div>
                <Link to="/vehicles" className="text-xs font-semibold text-[#E54F38] hover:underline whitespace-nowrap">
                  Manage Vehicles
                </Link>
              </div>
              {vehicleAlerts.length === 0 ? (
                <p className="text-sm text-emerald-700 dark:text-emerald-400 py-4">
                  All fleet PUC certificates, insurance policies, RC, and road tax documents are valid.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {vehicleAlerts.map((item) => (
                    <Link
                      key={item.id}
                      to="/vehicles"
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          <span className="font-mono text-[#E54F38] mr-2">{item.reg}</span>
                          {item.vehicle}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.docType} · {item.driver} · {item.location}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-xs shrink-0">
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">{item.daysLabel}</span>
                        <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">{item.expiryDate}</span>
                        <StatusText status={item.status} />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </motion.section>
          )}

        </div>

        {/* Right 1/3 Rail */}
        <div className="space-y-5">
          {/* Pending Approvals & Compliance Actions */}
          {w.pendingApprovals && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="mb-3">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Pending Actions
                  <span className="font-mono text-sm text-[#E54F38] tabular-nums">
                    {pending.leave + pending.assets + pending.reimbursements + pfEsic.totalPendingEmployees + vehicleAlerts.length}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Compliance &amp; requests awaiting action</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'PF / ESIC', count: pfEsic.totalPendingEmployees, to: '#pf-esic-compliance', onClick: () => scrollToSection('pf-esic-compliance') },
                  { label: 'Vehicle Docs', count: vehicleAlerts.length, to: '/vehicles' },
                  { label: 'Leave', count: pending.leave, to: '/leave' },
                  { label: 'Assets', count: pending.assets, to: '/assets' },
                  { label: 'Reimbursements', count: pending.reimbursements, to: '/payroll' },
                  { label: 'Projects', count: activeProjectsCount, to: '#project-staffing', onClick: () => scrollToSection('project-staffing') },
                ].map((item) =>
                  item.onClick ? (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 p-3 hover:border-[#E54F38]/60 transition-colors cursor-pointer"
                    >
                      <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">{item.count}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">{item.label}</p>
                    </button>
                  ) : (
                    <Link
                      key={item.label}
                      to={item.to}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 p-3 hover:border-[#E54F38]/60 transition-colors"
                    >
                      <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">{item.count}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">{item.label}</p>
                    </Link>
                  )
                )}
              </div>
            </motion.section>
          )}

          {/* Announcements */}
          {w.announcements && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    Announcements
                    <span className="inline-flex h-5 min-w-[20px] px-1.5 rounded-full bg-[#E54F38] text-white text-[11px] font-mono items-center justify-center tabular-nums">
                      {state.announcements.length}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Active company notices, newest first</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAnnouncementOpen(true)}
                  aria-label="Create announcement"
                  className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-[#E54F38] hover:bg-[#FDF1EF] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto pr-1">
                {state.announcements.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAnnId(a.id)}
                    className="w-full text-left py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 -mx-2 px-2 rounded-lg transition-colors cursor-pointer block"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {a.postedDate} · Expires {a.expiresDate}
                    </p>
                  </button>
                ))}
              </div>
            </motion.section>
          )}

          {/* Birthdays & Anniversaries */}
          {w.birthdays && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Birthdays &amp; Anniversaries
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{BIRTHDAYS_AND_ANNIVERSARIES.length}</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">December 2026 milestones</p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {BIRTHDAYS_AND_ANNIVERSARIES.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={item.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{item.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          {item.type === 'birthday' ? <Cake className="h-3 w-3 text-[#E54F38]" /> : <Award className="h-3 w-3 text-blue-500" />}
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className={`text-xs font-mono shrink-0 ${item.dateLabel === 'Today' ? 'font-bold text-[#E54F38]' : 'text-slate-500 dark:text-slate-400'}`}>
                      {item.dateLabel}
                    </span>
                  </div>
                ))}
              </div>
            </motion.section>
          )}
        </div>
      </div>

      {/* Update Vehicle Location Modal */}
      <Modal
        open={Boolean(editingVehicle)}
        onClose={() => setEditingVehicle(null)}
        title={editingVehicle ? `Update Location · ${editingVehicle.registrationNumber}` : 'Update Vehicle Location'}
        subtitle={editingVehicle ? `${editingVehicle.make} ${editingVehicle.model}` : ''}
        size="sm"
      >
        <form onSubmit={handleSaveLocation} className="space-y-4">
          <div>
            <label htmlFor="veh-loc-input" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Current Location
            </label>
            <input
              id="veh-loc-input"
              type="text"
              value={draftLocation}
              onChange={(e) => setDraftLocation(e.target.value)}
              placeholder="e.g. Pune Hinjewadi Plant · Gate 2"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingVehicle(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold cursor-pointer"
            >
              Save Location
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Announcement Modal */}
      <Modal open={announcementOpen} onClose={() => setAnnouncementOpen(false)} title="New Announcement" subtitle="Publish a notice to the Pine HRMS dashboard">
        <form onSubmit={handleAddAnnouncement} className="space-y-4">
          <div>
            <label htmlFor="ann-title" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Title</label>
            <input
              id="ann-title"
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="e.g. Holiday Office Hours"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
            />
          </div>
          <div>
            <label htmlFor="ann-body" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Message</label>
            <textarea
              id="ann-body"
              rows={3}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Write the announcement details..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
            />
          </div>
          <div>
            <label htmlFor="ann-exp" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Expiry Label</label>
            <input
              id="ann-exp"
              type="text"
              value={annExpires}
              onChange={(e) => setAnnExpires(e.target.value)}
              placeholder="Jan 31"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          {annError && <p className="text-xs text-red-600 dark:text-red-400">{annError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAnnouncementOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-sm font-semibold cursor-pointer">
              Publish
            </button>
          </div>
        </form>
      </Modal>

      {/* View Announcement Detail Modal */}
      <Modal
        open={Boolean(activeAnnouncement)}
        onClose={() => setSelectedAnnId(null)}
        title={activeAnnouncement?.title ?? 'Announcement'}
        subtitle={activeAnnouncement ? `${activeAnnouncement.postedDate} · By ${activeAnnouncement.author} · Expires ${activeAnnouncement.expiresDate}` : ''}
      >
        {activeAnnouncement && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{activeAnnouncement.body}</p>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  deleteAnnouncement(activeAnnouncement.id);
                  setSelectedAnnId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete announcement
              </button>
              <button
                type="button"
                onClick={() => setSelectedAnnId(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Customize Dashboard Modal */}
      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="Customize Dashboard" subtitle="Choose which widgets appear on your dashboard">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {([
            ['kpis', 'KPI Summary Cards'],
            ['projectStaffing', 'Project Staffing'],
            ['vehicleLocations', 'Vehicle Live Locations'],
            ['pfEsicCompliance', 'PF & ESIC Submission Status'],
            ['overdueTickets', 'Vehicle Compliance Alerts'],
            ['announcements', 'Announcements'],
            ['birthdays', 'Birthdays & Anniversaries'],
            ['pendingApprovals', 'Pending Actions'],
          ] as [keyof DashboardWidgets, string][]).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <input
                type="checkbox"
                checked={Boolean(draftWidgets[key])}
                onChange={(e) => setDraftWidgets((prev) => ({ ...prev, [key]: e.target.checked }))}
                className="rounded accent-[#E54F38]"
              />
              {label}
            </label>
          ))}
        </div>
        <div className="flex items-center justify-between pt-5 mt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() =>
              setDraftWidgets({
                kpis: true,
                projectStaffing: true,
                vehicleLocations: true,
                pfEsicCompliance: true,
                departmentHeadcount: true,
                leaveTrends: true,
                genderDistribution: true,
                leaveTypeBreakdown: true,
                attendanceOverview: false,
                recruitmentTrend: true,
                hireVsTurnover: true,
                openTickets: true,
                overdueTickets: true,
                announcements: true,
                birthdays: true,
                pendingApprovals: true,
              })
            }
            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
          >
            Reset to default
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCustomizeOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                updateDashboardWidgets(draftWidgets);
                setCustomizeOpen(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
