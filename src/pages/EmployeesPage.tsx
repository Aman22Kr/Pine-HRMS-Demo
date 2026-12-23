import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  List,
  LayoutGrid,
  Plus,
  Download,
  Trash2,
  Eye,
  SlidersHorizontal,
  Upload,
  Check,
} from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import {
  filterAndSortEmployees,
  buildCSV,
  computeSocialSecurity,
  formatCurrency,
  DEMO_TODAY,
} from '../utils/hrmsLogic';
import { DEPARTMENTS } from '../data/seedData';
import { Avatar, Modal, EmptyState } from '../components/ui';
import { ComplianceFormatsCard } from '../components/ComplianceFormatsCard';
import type { Gender, ShiftType } from '../types/hrms';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const INPUT_CLS =
  'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E54F38]';

export function EmployeesPage() {
  const { state, addEmployee, deleteEmployee, notify } = useHRMS();
  const [searchParams] = useSearchParams();

  const initialFilter = searchParams.get('filter');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [department, setDepartment] = useState('All');
  const [shift, setShift] = useState('All');
  const [onlineFilter, setOnlineFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [dailyFilter, setDailyFilter] = useState<'all' | 'checkedIn' | 'notCheckedIn'>(
    initialFilter === 'checkedIn' ? 'checkedIn' : initialFilter === 'notCheckedIn' ? 'notCheckedIn' : 'all'
  );
  const [sortBy, setSortBy] = useState<'name' | 'department' | 'hireDate' | 'salary'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);

  // 1. Employee profile (Employee ID creation)
  const [workName, setWorkName] = useState('');
  const [name, setName] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [presentAddress, setPresentAddress] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [pan, setPan] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [passbookFileName, setPassbookFileName] = useState('');
  const [wage, setWage] = useState('');
  const [pfNumber, setPfNumber] = useState('');
  const [esicNumber, setEsicNumber] = useState('');
  const [esicRevalidationDate, setEsicRevalidationDate] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');
  const [role, setRole] = useState('');
  const [newDept, setNewDept] = useState('Engineering');
  const [newShift, setNewShift] = useState<ShiftType>('Regular Shift');
  const [gender, setGender] = useState<Gender>('Not Specified');
  const [location, setLocation] = useState('Bengaluru, KA');
  const [skillCertNumber, setSkillCertNumber] = useState('');
  const [skillCertValidity, setSkillCertValidity] = useState('');
  const [joiningDate, setJoiningDate] = useState(DEMO_TODAY);

  // 2. Additional benefits (checkbox + blank space for numeric input)
  const [hraEnabled, setHraEnabled] = useState(false);
  const [hraAmount, setHraAmount] = useState('');
  const [conveyanceEnabled, setConveyanceEnabled] = useState(false);
  const [conveyanceAmount, setConveyanceAmount] = useState('');
  const [messChargeEnabled, setMessChargeEnabled] = useState(false);
  const [messChargeAmount, setMessChargeAmount] = useState('');
  const [mobileEnabled, setMobileEnabled] = useState(false);
  const [mobileAmount, setMobileAmount] = useState('');

  // 3. Appointment letter
  const [appointmentLetterGenerated, setAppointmentLetterGenerated] = useState(false);
  const [aadhaarOtpAccepted, setAadhaarOtpAccepted] = useState(false);

  const [formError, setFormError] = useState('');

  const socialSecurity = useMemo(
    () => computeSocialSecurity(Number(wage) || 0),
    [wage]
  );

  const employees = useMemo(
    () =>
      filterAndSortEmployees(state.employees, {
        search,
        department,
        shift,
        onlineOnly: onlineFilter === 'online',
        checkedInOnly: dailyFilter === 'checkedIn',
        notCheckedInOnly: dailyFilter === 'notCheckedIn',
        sortBy,
        sortDir,
      }).filter((e) => (onlineFilter === 'offline' ? !e.online : true)),
    [state.employees, search, department, shift, onlineFilter, dailyFilter, sortBy, sortDir]
  );

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const resetCreateForm = () => {
    setWorkName('');
    setName('');
    setPermanentAddress('');
    setPresentAddress('');
    setAadhaar('');
    setPan('');
    setPhone('');
    setEmail('');
    setEmergencyContact('');
    setBloodGroup('');
    setBankAccountNumber('');
    setBankIfsc('');
    setPassbookFileName('');
    setWage('');
    setPfNumber('');
    setEsicNumber('');
    setEsicRevalidationDate('');
    setPhotoDataUrl('');
    setPhotoFileName('');
    setRole('');
    setNewDept('Engineering');
    setNewShift('Regular Shift');
    setGender('Not Specified');
    setLocation('Bengaluru, KA');
    setSkillCertNumber('');
    setSkillCertValidity('');
    setJoiningDate(DEMO_TODAY);
    setHraEnabled(false);
    setHraAmount('');
    setConveyanceEnabled(false);
    setConveyanceAmount('');
    setMessChargeEnabled(false);
    setMessChargeAmount('');
    setMobileEnabled(false);
    setMobileAmount('');
    setAppointmentLetterGenerated(false);
    setAadhaarOtpAccepted(false);
    setFormError('');
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePassbookChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPassbookFileName(file.name);
  };

  const handleExportCSV = () => {
    const csv = buildCSV(
      ['Badge ID', 'Name', 'Email', 'Phone', 'Department', 'Designation', 'Shift', 'Location', 'Monthly Wage', 'PF Number', 'ESIC Number'],
      employees.map((e) => [
        e.badgeId,
        e.name,
        e.email,
        e.phone,
        e.department,
        e.role,
        e.shift,
        e.location,
        e.wage ?? Math.round(e.salary / 12),
        e.pfNumber ?? '',
        e.esicNumber ?? '',
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pine-hrms-employees.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${employees.length} employees to CSV.`);
  };

  const parseOptionalAmount = (raw: string): number | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !role.trim()) {
      setFormError('Name, mobile number, and designation are required.');
      return;
    }

    const monthlyWage = Number(wage) || 0;
    const annualSalary = monthlyWage > 0 ? Math.round(monthlyWage * 12) : 0;

    addEmployee({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      department: newDept,
      role: role.trim(),
      shift: newShift,
      managerId: 'emp-0',
      company: state.settings.companyName,
      status: 'Active',
      workMode: 'On-site',
      online: true,
      checkedInToday: true,
      onLeaveToday: false,
      shiftAssigned: true,
      gender,
      hireDate: joiningDate || DEMO_TODAY,
      birthday: '05-15',
      salary: annualSalary,
      location: location.trim() || workName.trim() || 'India',
      workName: workName.trim() || undefined,
      permanentAddress: permanentAddress.trim() || undefined,
      presentAddress: presentAddress.trim() || undefined,
      aadhaar: aadhaar.trim() || undefined,
      pan: pan.trim().toUpperCase() || undefined,
      emergencyContact: emergencyContact.trim() || undefined,
      bloodGroup: bloodGroup || undefined,
      bankAccountNumber: bankAccountNumber.trim() || undefined,
      bankIfsc: bankIfsc.trim().toUpperCase() || undefined,
      bankAccountDetails:
        bankAccountNumber.trim() || bankIfsc.trim()
          ? `A/C ${bankAccountNumber.trim() || '—'}${bankIfsc.trim() ? ` · IFSC ${bankIfsc.trim().toUpperCase()}` : ''}`
          : undefined,
      passbookFileName: passbookFileName || undefined,
      wage: monthlyWage || undefined,
      pfNumber: pfNumber.trim() || undefined,
      esicNumber: esicNumber.trim() || undefined,
      esicRevalidationDate: esicRevalidationDate || undefined,
      photoDataUrl: photoDataUrl || undefined,
      photoFileName: photoFileName || undefined,
      skillCertNumber: skillCertNumber.trim() || undefined,
      skillCertValidity: skillCertValidity || undefined,
      benefits: {
        hraEnabled,
        hraAmount: parseOptionalAmount(hraAmount),
        conveyanceEnabled,
        conveyanceAmount: parseOptionalAmount(conveyanceAmount),
        messChargeEnabled,
        messChargeAmount: parseOptionalAmount(messChargeAmount),
        mobileEnabled,
        mobileAmount: parseOptionalAmount(mobileAmount),
      },
      appointmentLetterGenerated,
      aadhaarOtpAccepted,
      recoveries: {
        advance: 0,
        fine: 0,
        damage: 0,
        other: 0,
        remarks: '',
      },
    });

    resetCreateForm();
    setCreateOpen(false);
  };

  const allSelected = employees.length > 0 && employees.every((e) => selectedIds.includes(e.id));

  const formatAmt = (val: number) => formatCurrency(val, state.settings.currency);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Employees</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Showing {employees.length} of {state.employees.length} team members
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employees..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
            />
          </div>

          <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-2 cursor-pointer ${viewMode === 'list' ? 'bg-[#FDF1EF] text-[#E54F38] dark:bg-[#E54F38]/20' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('card')}
              aria-label="Card view"
              className={`p-2 cursor-pointer ${viewMode === 'card' ? 'bg-[#FDF1EF] text-[#E54F38] dark:bg-[#E54F38]/20' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#E54F38] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#E54F38] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" /> Create
          </button>
        </div>
      </div>

      {/* Filter bar */}
      {showFilters && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>

          <select
            aria-label="Filter by shift"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100"
          >
            <option value="All">All Shifts</option>
            <option value="Regular Shift">Regular Shift</option>
            <option value="Morning Shift">Morning Shift</option>
            <option value="Evening Shift">Evening Shift</option>
            <option value="Night Shift">Night Shift</option>
          </select>

          <select
            aria-label="Filter by daily attendance"
            value={dailyFilter}
            onChange={(e) => setDailyFilter(e.target.value as typeof dailyFilter)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Attendance</option>
            <option value="checkedIn">Checked In Today</option>
            <option value="notCheckedIn">Not Checked In</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setDepartment('All');
              setShift('All');
              setDailyFilter('all');
              setOnlineFilter('all');
              setSearch('');
            }}
            className="text-xs font-medium text-[#E54F38] hover:underline ml-auto cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Sub-bar with Selection & Online toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedIds(allSelected ? [] : employees.map((e) => e.id))}
            className="rounded-lg border border-[#E54F38]/50 text-[#E54F38] bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold cursor-pointer tabular-nums"
          >
            {selectedIds.length > 0 ? `Selected (${selectedIds.length})` : `Select (${employees.length})`}
          </button>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                selectedIds.forEach((id) => deleteEmployee(id));
                setSelectedIds([]);
              }}
              className="rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Delete Selected
            </button>
          )}
        </div>
        <div className="flex rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
          {(['all', 'online', 'offline'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setOnlineFilter(mode)}
              className={`px-3 py-1 rounded-md capitalize font-medium cursor-pointer ${
                onlineFilter === mode ? 'bg-slate-900 dark:bg-[#E54F38] text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {employees.length === 0 ? (
        <EmptyState
          title="No matching employees"
          description="Try adjusting your search query or clearing active filters."
          actionLabel="Clear Filters"
          onAction={() => {
            setSearch('');
            setDepartment('All');
            setShift('All');
            setDailyFilter('all');
            setOnlineFilter('all');
          }}
        />
      ) : viewMode === 'list' ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[820px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all employees"
                    checked={allSelected}
                    onChange={() => setSelectedIds(allSelected ? [] : employees.map((e) => e.id))}
                    className="rounded accent-[#E54F38]"
                  />
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort('name')} className="hover:text-[#E54F38] cursor-pointer">
                    Employee {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort('department')} className="hover:text-[#E54F38] cursor-pointer">
                    Department {sortBy === 'department' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">Manager</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {employees.map((emp) => {
                const mgr = state.employees.find((m) => m.id === emp.managerId);
                return (
                  <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${emp.name}`}
                        checked={selectedIds.includes(emp.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(emp.id) ? prev.filter((id) => id !== emp.id) : [...prev, emp.id]
                          )
                        }
                        className="rounded accent-[#E54F38]"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <Link to={`/employees/${emp.id}`} className="flex items-center gap-2.5 group">
                        <Avatar name={emp.name} avatarKey={emp.avatarKey} src={emp.photoDataUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#E54F38] truncate">
                            {emp.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{emp.badgeId} · {emp.role}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">{emp.email || '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums whitespace-nowrap">{emp.phone}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300">{emp.department}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{emp.shift}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400">{mgr?.name ?? 'None'}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/employees/${emp.id}`}
                          aria-label={`View ${emp.name}`}
                          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-[#E54F38] hover:border-[#E54F38]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => deleteEmployee(emp.id)}
                          aria-label={`Delete ${emp.name}`}
                          className="h-8 w-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {employees.map((emp) => (
            <Link
              key={emp.id}
              to={`/employees/${emp.id}`}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#E54F38]/60 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Avatar name={emp.name} avatarKey={emp.avatarKey} src={emp.photoDataUrl} size="lg" />
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white truncate">{emp.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{emp.role}</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                <p>{emp.department} · {emp.location}</p>
                <p className="truncate">{emp.email || 'Email not provided'}</p>
                <p className="font-mono text-slate-400">{emp.badgeId} · {emp.online ? 'Online' : 'Offline'}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* 6. Formats required (Excel and PDF) */}
      {(() => {
        const formatTarget =
          state.employees.find((e) => selectedIds.includes(e.id)) ??
          employees[0] ??
          state.employees[0];
        if (!formatTarget) return null;
        return (
          <ComplianceFormatsCard
            employee={formatTarget}
            companyName={state.settings.companyName}
            onDownloaded={(msg) => notify(msg)}
            subtitle={`Sample employee: ${formatTarget.name} (${formatTarget.badgeId}) — select month to download demo Excel or PDF`}
            monthInputId="dir-compliance-month"
          />
        );
      })()}

      {/* Create Employee Modal — Employee Profile, ID Creation and Social Security */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Employee Profile, ID Creation and Social Security"
        subtitle="Complete employee profile, statutory registrations, benefits, and recovery details"
        size="xl"
      >
        <form onSubmit={handleCreate} className="space-y-6">
          {/* Section 1 */}
          <section className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                1. Employee profile (Employee ID creation)
              </h3>
              <div className="flex items-center gap-2 sm:w-72">
                <label htmlFor="emp-work-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                  Work name:
                </label>
                <input
                  id="emp-work-name"
                  value={workName}
                  onChange={(e) => setWorkName(e.target.value)}
                  placeholder="Site / unit / project name"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2 w-12 font-semibold">No.</th>
                    <th className="px-3 py-2 w-48 font-semibold">Field</th>
                    <th className="px-3 py-2 font-semibold">Details / Entry</th>
                    <th className="px-3 py-2 w-44 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">1</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-name">Name *</label>
                    </td>
                    <td className="px-3 py-2">
                      <input id="emp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full legal name" className={INPUT_CLS} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">As per Aadhaar</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500 align-top pt-3">2</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200 align-top pt-3">Address</td>
                    <td className="px-3 py-2 space-y-2">
                      <input
                        id="emp-perm-addr"
                        aria-label="Permanent address"
                        value={permanentAddress}
                        onChange={(e) => setPermanentAddress(e.target.value)}
                        placeholder="Permanent address"
                        className={INPUT_CLS}
                      />
                      <input
                        id="emp-pres-addr"
                        aria-label="Present address"
                        value={presentAddress}
                        onChange={(e) => setPresentAddress(e.target.value)}
                        placeholder="Present address"
                        className={INPUT_CLS}
                      />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400 align-top pt-3">Permanent and present</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">3</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-aadhaar">Aadhaar</label>
                    </td>
                    <td className="px-3 py-2">
                      <input id="emp-aadhaar" value={aadhaar} onChange={(e) => setAadhaar(e.target.value)} placeholder="XXXX XXXX XXXX" className={`${INPUT_CLS} font-mono`} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">12-digit number</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">4</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-pan">PAN</label>
                    </td>
                    <td className="px-3 py-2">
                      <input id="emp-pan" value={pan} onChange={(e) => setPan(e.target.value)} placeholder="ABCDE1234F" className={`${INPUT_CLS} font-mono uppercase placeholder:normal-case`} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">Optional</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">5</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-phone">Mobile number *</label>
                    </td>
                    <td className="px-3 py-2">
                      <input id="emp-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className={`${INPUT_CLS} font-mono`} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">OTP / Aadhaar linked</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">6</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-email">Email ID</label>
                    </td>
                    <td className="px-3 py-2">
                      <input id="emp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.in" className={INPUT_CLS} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">Optional</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">7</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-emergency">Emergency contact number</label>
                    </td>
                    <td className="px-3 py-2">
                      <input id="emp-emergency" type="tel" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="+91 98XXX XXXXX" className={`${INPUT_CLS} font-mono`} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">Family / guardian</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">8</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-blood">Blood group</label>
                    </td>
                    <td className="px-3 py-2">
                      <select id="emp-blood" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={INPUT_CLS}>
                        <option value="">Select blood group</option>
                        {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">For ID card</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500 align-top pt-3">9</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200 align-top pt-3">Account details</td>
                    <td className="px-3 py-2 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          id="emp-bank-acc"
                          aria-label="Bank account number"
                          value={bankAccountNumber}
                          onChange={(e) => setBankAccountNumber(e.target.value)}
                          placeholder="Account number"
                          className={`${INPUT_CLS} font-mono`}
                        />
                        <input
                          id="emp-bank-ifsc"
                          aria-label="IFSC code"
                          value={bankIfsc}
                          onChange={(e) => setBankIfsc(e.target.value)}
                          placeholder="IFSC code"
                          className={`${INPUT_CLS} font-mono uppercase placeholder:normal-case`}
                        />
                      </div>
                      <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:border-[#E54F38] cursor-pointer">
                        <Upload className="h-3.5 w-3.5 text-[#E54F38]" />
                        <span>{passbookFileName ? passbookFileName : 'Upload passbook / cancelled cheque'}</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg"
                          onChange={handlePassbookChange}
                          className="sr-only"
                        />
                      </label>
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400 align-top pt-3">Upload passbook / cancelled cheque (PDF / JPEG)</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">10</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-wage">Wage (Monthly ₹)</label>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        id="emp-wage"
                        type="number"
                        min="0"
                        step="any"
                        value={wage}
                        onChange={(e) => setWage(e.target.value)}
                        placeholder="e.g. 20000"
                        className={`${INPUT_CLS} font-mono tabular-nums`}
                      />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">Plus additional benefits (see below)</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">11</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-pf">PF number</label>
                    </td>
                    <td className="px-3 py-2">
                      <input id="emp-pf" value={pfNumber} onChange={(e) => setPfNumber(e.target.value)} placeholder="MH/BAN/0000000/000/00001" className={`${INPUT_CLS} font-mono`} />
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">UAN / PF member ID</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">12</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-esic">ESIC number</label>
                    </td>
                    <td className="px-3 py-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input id="emp-esic" value={esicNumber} onChange={(e) => setEsicNumber(e.target.value)} placeholder="31-00-XXXXXX-XXX" className={`${INPUT_CLS} font-mono`} />
                        <input
                          id="emp-esic-rev"
                          aria-label="ESIC revalidation date"
                          type="date"
                          value={esicRevalidationDate}
                          onChange={(e) => setEsicRevalidationDate(e.target.value)}
                          className={`${INPUT_CLS} font-mono`}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">Revalidation</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">13</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">Photo</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-3">
                        {photoDataUrl && (
                          <img src={photoDataUrl} alt="Employee preview" className="h-10 w-10 rounded-full object-cover border border-slate-200 dark:border-slate-700" />
                        )}
                        <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:border-[#E54F38] cursor-pointer">
                          <Upload className="h-3.5 w-3.5 text-[#E54F38]" />
                          <span>{photoFileName || 'Upload photo (JPEG / PNG)'}</span>
                          <input type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only" />
                        </label>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">Passport size photo</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500 align-top pt-3">14</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200 align-top pt-3">
                      <label htmlFor="emp-role">Designation *</label>
                    </td>
                    <td className="px-3 py-2 space-y-2">
                      <input id="emp-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Site Supervisor / Software Engineer" className={INPUT_CLS} />
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1.15fr] gap-2">
                        <select id="emp-dept" aria-label="Department" value={newDept} onChange={(e) => setNewDept(e.target.value)} className={`${INPUT_CLS} px-2.5 text-xs`}>
                          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                        <select id="emp-shift" aria-label="Shift" value={newShift} onChange={(e) => setNewShift(e.target.value as ShiftType)} className={`${INPUT_CLS} px-2.5 text-xs`}>
                          <option value="Regular Shift">Regular Shift</option>
                          <option value="Morning Shift">Morning Shift</option>
                          <option value="Evening Shift">Evening Shift</option>
                          <option value="Night Shift">Night Shift</option>
                        </select>
                        <select id="emp-gender" aria-label="Gender" value={gender} onChange={(e) => setGender(e.target.value as Gender)} className={`${INPUT_CLS} px-2.5 text-xs`}>
                          <option value="Female">Female</option>
                          <option value="Male">Male</option>
                          <option value="Not Specified">Not Specified</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400 align-top pt-3">Role, dept &amp; shift</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">15</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-skill-cert">Skill certification / licence number</label>
                    </td>
                    <td className="px-3 py-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input id="emp-skill-cert" value={skillCertNumber} onChange={(e) => setSkillCertNumber(e.target.value)} placeholder="Certificate / licence no." className={`${INPUT_CLS} font-mono`} />
                        <input
                          id="emp-skill-valid"
                          aria-label="Certification validity date"
                          type="date"
                          value={skillCertValidity}
                          onChange={(e) => setSkillCertValidity(e.target.value)}
                          className={`${INPUT_CLS} font-mono`}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">With validity</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-2 font-mono text-slate-500">16</td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      <label htmlFor="emp-doj">Date of joining</label>
                    </td>
                    <td className="px-3 py-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input id="emp-doj" type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} className={`${INPUT_CLS} font-mono`} />
                        <input id="emp-loc" aria-label="Work location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, State" className={INPUT_CLS} />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">Joining date &amp; city</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 2: Additional benefits */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
              2. Additional benefits
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: 'ben-hra',
                  label: 'HRA',
                  checked: hraEnabled,
                  onToggle: setHraEnabled,
                  value: hraAmount,
                  onChange: setHraAmount,
                },
                {
                  id: 'ben-conv',
                  label: 'Conveyance',
                  checked: conveyanceEnabled,
                  onToggle: setConveyanceEnabled,
                  value: conveyanceAmount,
                  onChange: setConveyanceAmount,
                },
                {
                  id: 'ben-mess',
                  label: 'Mess charge',
                  checked: messChargeEnabled,
                  onToggle: setMessChargeEnabled,
                  value: messChargeAmount,
                  onChange: setMessChargeAmount,
                },
                {
                  id: 'ben-mobile',
                  label: 'Mobile',
                  checked: mobileEnabled,
                  onToggle: setMobileEnabled,
                  value: mobileAmount,
                  onChange: setMobileAmount,
                },
              ].map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 px-3.5 py-2.5"
                >
                  <label htmlFor={`${b.id}-chk`} className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap">
                    <input
                      id={`${b.id}-chk`}
                      type="checkbox"
                      checked={b.checked}
                      onChange={(e) => b.onToggle(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#E54F38]"
                    />
                    {b.label}
                  </label>
                  <input
                    id={`${b.id}-val`}
                    aria-label={`${b.label} amount`}
                    type="number"
                    min="0"
                    step="any"
                    value={b.value}
                    onChange={(e) => {
                      b.onChange(e.target.value);
                      if (e.target.value.trim() !== '' && !b.checked) {
                        b.onToggle(true);
                      }
                    }}
                    placeholder=""
                    className="w-36 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-right font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Appointment letter */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
              3. Appointment letter
            </h3>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-4">
              <button
                type="button"
                onClick={() => setAppointmentLetterGenerated((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  appointmentLetterGenerated
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-[#E54F38]'
                }`}
              >
                {appointmentLetterGenerated && <Check className="h-3.5 w-3.5" />}
                {appointmentLetterGenerated ? 'Appointment letter generated' : 'Generate the appointment letter'}
              </button>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aadhaarOtpAccepted}
                  onChange={(e) => setAadhaarOtpAccepted(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#E54F38]"
                />
                Get acceptance through Aadhaar / OTP
              </label>
            </div>
          </section>

          {/* Section 4: Social security contributions */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                4. Social security contributions
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {socialSecurity.monthlyWage > 0
                  ? `Daily wage: ${formatAmt(socialSecurity.dailyWage)}/day · Monthly base: ${formatAmt(socialSecurity.monthlyWage)}`
                  : 'Enter monthly wage in field #10 to preview amounts'}
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Component</th>
                    <th className="px-3 py-2 font-semibold">Rate</th>
                    <th className="px-3 py-2 font-semibold">Limit / eligibility</th>
                    <th className="px-3 py-2 font-semibold text-right">Monthly Estimate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  <tr>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100">ESIC</td>
                    <td className="px-3 py-2.5">Employee 0.75%, Employer 3.25%</td>
                    <td className="px-3 py-2.5">Eligible when wage is up to ₹807.69 per day</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {socialSecurity.monthlyWage === 0
                        ? '—'
                        : socialSecurity.esicEligible
                          ? `Emp ${formatAmt(socialSecurity.esicEmployee)} / Er ${formatAmt(socialSecurity.esicEmployer)}`
                          : 'Not eligible'}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100">PF</td>
                    <td className="px-3 py-2.5">Employee 12%, Employer 13%</td>
                    <td className="px-3 py-2.5">Maximum wage ₹25,000</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {socialSecurity.monthlyWage === 0
                        ? '—'
                        : `Emp ${formatAmt(socialSecurity.pfEmployee)} / Er ${formatAmt(socialSecurity.pfEmployer)}`}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100">Gratuity</td>
                    <td className="px-3 py-2.5">4.81%</td>
                    <td className="px-3 py-2.5">Continuous service of 1 year</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {socialSecurity.monthlyWage === 0 ? '—' : formatAmt(socialSecurity.gratuity)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100">Bonus</td>
                    <td className="px-3 py-2.5">8.33%</td>
                    <td className="px-3 py-2.5">30 days&apos; attendance (April to March)</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {socialSecurity.monthlyWage === 0 ? '—' : formatAmt(socialSecurity.bonus)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100">Leave with wages (LWW)</td>
                    <td className="px-3 py-2.5">5%</td>
                    <td className="px-3 py-2.5">20 days&apos; attendance (January to December); 180 days&apos; attendance without leaving service</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {socialSecurity.monthlyWage === 0 ? '—' : formatAmt(socialSecurity.leaveWithWages)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {formError && <p className="text-xs font-medium text-red-600 dark:text-red-400">{formError}</p>}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold cursor-pointer"
            >
              Save Employee
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
