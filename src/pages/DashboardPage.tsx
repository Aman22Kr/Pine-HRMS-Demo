import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  UserCheck,
  UserX,
  CalendarOff,
  RefreshCw,
  SlidersHorizontal,
  LayoutDashboard,
  Plus,
  ArrowUpRight,
  Trash2,
  Cake,
  Award,
  Car,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { useHRMS } from '../context/HRMSContext';
import {
  computeDashboardKPIs,
  computeDepartmentHeadcount,
  computeGenderDistribution,
  computeTurnoverRate,
  countPendingApprovals,
  computeVehicleStats,
  getComplianceStatus,
  DEMO_TODAY,
} from '../utils/hrmsLogic';
import {
  LEAVE_TRENDS_DATA,
  LEAVE_TYPE_BREAKDOWN_DATA,
  ATTENDANCE_OVERVIEW_DATA,
  HIRE_VS_TURNOVER_OVERALL,
  HIRE_VS_TURNOVER_BY_DEPT,
  CHART_COLORS,
  BIRTHDAYS_AND_ANNIVERSARIES,
  DEPARTMENTS,
} from '../data/seedData';
import { Avatar, Modal, StatusText, sectionVariants, staggerContainer } from '../components/ui';
import type { DateRangePreset, DashboardWidgets } from '../types/hrms';

const DATE_PRESETS: { id: DateRangePreset; label: string; start: string; end: string }[] = [
  { id: 'today', label: 'Today', start: '2026-12-22', end: '2026-12-22' },
  { id: 'this_week', label: 'This Week', start: '2026-12-21', end: '2026-12-27' },
  { id: 'last_week', label: 'Last Week', start: '2026-12-14', end: '2026-12-20' },
  { id: 'this_month', label: 'This Month', start: '2026-12-01', end: '2026-12-31' },
  { id: 'last_month', label: 'Last Month', start: '2026-11-01', end: '2026-11-30' },
  { id: 'this_year', label: 'This Year', start: '2026-01-01', end: '2026-12-31' },
];

export function DashboardPage() {
  const { state, theme, addAnnouncement, deleteAnnouncement, updateDashboardWidgets, notify } = useHRMS();

  const [preset, setPreset] = useState<DateRangePreset>('this_month');
  const [dateStart, setDateStart] = useState('2026-12-01');
  const [dateEnd, setDateEnd] = useState('2026-12-31');
  const [genderDept, setGenderDept] = useState('All');
  const [turnoverMode, setTurnoverMode] = useState<'overall' | 'dept'>('overall');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [draftWidgets, setDraftWidgets] = useState<DashboardWidgets>(state.dashboardWidgets);
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annExpires, setAnnExpires] = useState('Jan 31');
  const [annError, setAnnError] = useState('');
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(null);

  const axisColor = theme === 'dark' ? '#94A3B8' : '#64748B';
  const gridColor = theme === 'dark' ? '#334155' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F1F5F9' : '#0F172A',
  };

  const kpis = useMemo(() => computeDashboardKPIs(state.employees), [state.employees]);
  const deptHeadcount = useMemo(() => computeDepartmentHeadcount(state.employees), [state.employees]);
  const genderData = useMemo(() => computeGenderDistribution(state.employees, genderDept), [state.employees, genderDept]);
  const vehicleStats = useMemo(() => computeVehicleStats(state.vehicles, DEMO_TODAY), [state.vehicles]);
  const turnoverRate = computeTurnoverRate(11, kpis.totalEmployees);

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

  const vehicleAlerts = useMemo(() => {
    const alerts: {
      id: string;
      reg: string;
      vehicle: string;
      driver: string;
      docType: string;
      expiryDate: string;
      status: 'Expiring Soon' | 'Expired';
    }[] = [];

    for (const v of state.vehicles) {
      const driver = state.employees.find((e) => e.id === v.assignedToId)?.name ?? 'Unassigned';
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
            docType: c.docType,
            expiryDate: c.expiryDate,
            status: st,
          });
        }
      }
    }

    return alerts.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [state.vehicles, state.employees]);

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

  const w = state.dashboardWidgets;

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Dashboard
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
                setDraftWidgets(state.dashboardWidgets);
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

      {/* KPI Row */}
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
            <Link
              to="/employees?filter=checkedIn"
              className="group relative block overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#E54F38]/50 transition-colors"
            >
              <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <UserCheck className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">Checked In Today</p>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {kpis.checkedInToday}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {Math.round((kpis.checkedInToday / Math.max(1, kpis.totalEmployees)) * 100)}% attendance today
              </p>
              <div className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-slate-100 dark:bg-slate-800/70" />
            </Link>
          </motion.div>

          <motion.div variants={sectionVariants} whileHover={{ y: -3 }}>
            <Link
              to="/employees?filter=notCheckedIn"
              className="group relative block overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#E54F38]/50 transition-colors"
            >
              <div className="h-10 w-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <UserX className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">Not Checked In Today</p>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {kpis.notCheckedInToday}
              </p>
              <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-400 tabular-nums">
                {kpis.noShiftAssigned} no shift assigned
              </p>
              <div className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-slate-100 dark:bg-slate-800/70" />
            </Link>
          </motion.div>

          <motion.div variants={sectionVariants} whileHover={{ y: -3 }}>
            <Link
              to="/leave"
              className="group relative block overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#E54F38]/50 transition-colors"
            >
              <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <CalendarOff className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">On Leave</p>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {kpis.onLeaveToday}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {pending.leave} pending approval
              </p>
              <div className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-slate-100 dark:bg-slate-800/70" />
            </Link>
          </motion.div>
        </motion.div>
      )}

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        {/* Left 2/3 Analytics column */}
        <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Department Headcount */}
          {w.departmentHeadcount && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="h-[3px] bg-gradient-to-r from-blue-500 to-violet-500" />
              <div className="p-5">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Department Headcount</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Active employees across {deptHeadcount.length} departments</p>
                <div className="h-60 mt-3 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={deptHeadcount}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={62}
                        outerRadius={92}
                        paddingAngle={2}
                      >
                        {deptHeadcount.map((entry, idx) => (
                          <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Total</span>
                    <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{kpis.totalEmployees}</span>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {deptHeadcount.slice(0, 6).map((d, i) => (
                    <span key={d.name} className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                      {d.name} ({d.value})
                    </span>
                  ))}
                </div>
              </div>
            </motion.section>
          )}

          {/* Leave Trends */}
          {w.leaveTrends && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="h-[3px] bg-gradient-to-r from-fuchsia-500 to-[#E54F38]" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Leave Trends</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Approved leave requests · December 2026</p>
                  </div>
                  <Link
                    to="/leave"
                    aria-label="Open Leave dashboard"
                    className="h-8 w-8 rounded-lg bg-[#FDF1EF] dark:bg-slate-800 text-[#E54F38] flex items-center justify-center hover:bg-[#FCE0DB] transition-colors shrink-0"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="h-60 mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={LEAVE_TRENDS_DATA} margin={{ top: 10, right: 34, left: -24, bottom: 0 }}>
                      <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="period" interval={0} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line type="monotone" dataKey="Engineering" stroke="#2563EB" strokeWidth={2.2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="Sales" stroke="#F59E0B" strokeWidth={2.2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="Finance" stroke="#7C3AED" strokeWidth={2.2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="HR" stroke="#16A34A" strokeWidth={2.2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </motion.section>
          )}

          {/* Gender Distribution */}
          {w.genderDistribution && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Gender Distribution</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Active employees</p>
                </div>
                <select
                  aria-label="Filter gender distribution by department"
                  value={genderDept}
                  onChange={(e) => setGenderDept(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200"
                >
                  <option value="All">Overall</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="h-56 mt-3 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={genderData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={84} paddingAngle={3}>
                      <Cell fill="#E54F38" />
                      <Cell fill="#2563EB" />
                      <Cell fill="#94A3B8" />
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Total</span>
                  <span className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {genderData.reduce((sum, g) => sum + g.value, 0)}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                {genderData.map((g, i) => (
                  <span key={g.name} className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: ['#E54F38', '#2563EB', '#94A3B8'][i] }} />
                    {g.name}: <strong className="font-mono">{g.value}</strong>
                  </span>
                ))}
              </div>
            </motion.section>
          )}

          {/* Leave Type Breakdown */}
          {w.leaveTypeBreakdown && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Leave Type Breakdown</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Approved vs pending percentage</p>
              <div className="h-60 mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={LEAVE_TYPE_BREAKDOWN_DATA} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="type" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Approved" stackId="a" fill="#16A34A" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Pending" stackId="a" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.section>
          )}

          {/* Attendance Daily Overview */}
          {w.attendanceOverview && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Attendance Daily Overview</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">On-time, late arrivals & early departures by department — Today</p>
              <div className="h-64 mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ATTENDANCE_OVERVIEW_DATA} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="dept" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="On Time" stackId="att" fill="#16A34A" />
                    <Bar dataKey="Late Arrival" stackId="att" fill="#F59E0B" />
                    <Bar dataKey="Early Departure" stackId="att" fill="#E54F38" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.section>
          )}

          {/* Hire vs Turnover */}
          {w.hireVsTurnover && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Hire vs Turnover</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    6-month turnover rate: <strong className="text-slate-800 dark:text-slate-200">{turnoverRate}%</strong>
                  </p>
                </div>
                <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setTurnoverMode('overall')}
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${turnoverMode === 'overall' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'}`}
                  >
                    Overall
                  </button>
                  <button
                    type="button"
                    onClick={() => setTurnoverMode('dept')}
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${turnoverMode === 'dept' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'}`}
                  >
                    Dept
                  </button>
                </div>
              </div>
              <div className="h-56 mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={turnoverMode === 'overall' ? HIRE_VS_TURNOVER_OVERALL : HIRE_VS_TURNOVER_BY_DEPT}
                    margin={{ top: 10, right: 8, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" interval={0} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="New Hires" fill="#16A34A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Exits" fill="#E54F38" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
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
                    {vehicleStats.total} fleet vehicles · {vehicleStats.pucAttention} PUC & {vehicleStats.insuranceAttention} insurance needing attention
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
                          {item.docType} · Assigned to {item.driver}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-xs shrink-0">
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
                Birthdays & Anniversaries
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

          {/* Pending Approvals */}
          {w.pendingApprovals && (
            <motion.section variants={sectionVariants} initial="hidden" animate="visible" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="mb-3">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Pending Approvals
                  <span className="font-mono text-sm text-[#E54F38] tabular-nums">
                    {pending.leave + pending.attendance + pending.assets + pending.reimbursements}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">All dates awaiting action</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Leave', count: pending.leave, to: '/leave' },
                  { label: 'Attendance', count: pending.attendance, to: '/attendance' },
                  { label: 'Assets', count: pending.assets, to: '/assets' },
                  { label: 'Reimbursements', count: pending.reimbursements, to: '/payroll' },
                ].map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 p-3 hover:border-[#E54F38]/60 transition-colors"
                  >
                    <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">{item.count}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">{item.label}</p>
                  </Link>
                ))}
              </div>
            </motion.section>
          )}
        </div>
      </div>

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
      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="Customize Dashboard" subtitle="Choose which widgets appear on your executive dashboard">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {([
            ['kpis', 'KPI Summary Cards'],
            ['departmentHeadcount', 'Department Headcount'],
            ['leaveTrends', 'Leave Trends'],
            ['genderDistribution', 'Gender Distribution'],
            ['leaveTypeBreakdown', 'Leave Type Breakdown'],
            ['attendanceOverview', 'Attendance Daily Overview'],
            ['hireVsTurnover', 'Hire vs Turnover'],
            ['overdueTickets', 'Vehicle Compliance Alerts'],
            ['announcements', 'Announcements'],
            ['birthdays', 'Birthdays & Anniversaries'],
            ['pendingApprovals', 'Pending Approvals'],
          ] as [keyof DashboardWidgets, string][]).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <input
                type="checkbox"
                checked={draftWidgets[key]}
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
                departmentHeadcount: true,
                leaveTrends: true,
                genderDistribution: true,
                leaveTypeBreakdown: true,
                attendanceOverview: true,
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
