import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Building2, Calendar, Edit3 } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { Avatar, Modal, StatusText, EmptyState } from '../components/ui';
import { ComplianceFormatsCard } from '../components/ComplianceFormatsCard';
import { formatCurrency, computeSocialSecurity } from '../utils/hrmsLogic';
import { DEPARTMENTS } from '../data/seedData';
import type { ShiftType } from '../types/hrms';

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { state, updateEmployee, notify } = useHRMS();
  const employee = state.employees.find((e) => e.id === id);

  const [tab, setTab] = useState<'overview' | 'attendance' | 'leave' | 'assets'>('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [draftRole, setDraftRole] = useState(employee?.role ?? '');
  const [draftDept, setDraftDept] = useState(employee?.department ?? 'Engineering');
  const [draftShift, setDraftShift] = useState<ShiftType>(employee?.shift ?? 'Regular Shift');
  const [draftPhone, setDraftPhone] = useState(employee?.phone ?? '');
  const [draftLocation, setDraftLocation] = useState(employee?.location ?? '');

  if (!employee) {
    return (
      <EmptyState
        title="Employee not found"
        description="The requested employee profile does not exist in this local workspace."
        actionLabel="Back to Employees"
        onAction={() => { window.location.hash = '#/employees'; }}
      />
    );
  }

  const manager = state.employees.find((m) => m.id === employee.managerId);
  const reports = state.employees.filter((r) => r.managerId === employee.id);
  const attendanceLogs = state.attendance.filter((a) => a.employeeId === employee.id);
  const leaves = state.leaveRequests.filter((l) => l.employeeId === employee.id);
  const assets = state.assets.filter((a) => a.assignedToId === employee.id);
  const monthlyWage = employee.wage ?? Math.round(employee.salary / 12);
  const ss = computeSocialSecurity(monthlyWage);
  const fmt = (val: number) => formatCurrency(val, state.settings.currency);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateEmployee(employee.id, {
      role: draftRole.trim() || employee.role,
      department: draftDept,
      shift: draftShift,
      phone: draftPhone.trim() || employee.phone,
      location: draftLocation.trim() || employee.location,
    });
    setEditOpen(false);
  };

  return (
    <div className="space-y-6">
      <Link to="/employees" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#E54F38]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Employees
      </Link>

      {/* Header Profile Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar name={employee.name} avatarKey={employee.avatarKey} src={employee.photoDataUrl} size="xl" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{employee.name}</h1>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{employee.badgeId}</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              {employee.role} · {employee.department}
              {employee.workName ? ` · ${employee.workName}` : ''}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {employee.email || 'Not provided'}</span>
              <span className="inline-flex items-center gap-1 font-mono"><Phone className="h-3.5 w-3.5" /> {employee.phone}</span>
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {employee.location}</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setDraftRole(employee.role);
            setDraftDept(employee.department);
            setDraftShift(employee.shift);
            setDraftPhone(employee.phone);
            setDraftLocation(employee.location);
            setEditOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold px-4 py-2 transition-colors cursor-pointer whitespace-nowrap self-start md:self-center"
        >
          <Edit3 className="h-3.5 w-3.5" /> Edit Profile
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        {([
          ['overview', 'Overview'],
          ['attendance', `Attendance (${attendanceLogs.length})`],
          ['leave', `Leave (${leaves.length})`],
          ['assets', `Assets (${assets.length})`],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === key
                ? 'border-[#E54F38] text-[#E54F38]'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">Employment &amp; Statutory Profile</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div><dt className="text-xs text-slate-500">Department</dt><dd className="font-medium mt-0.5 flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 text-slate-400" /> {employee.department}</dd></div>
                <div><dt className="text-xs text-slate-500">Assigned Shift</dt><dd className="font-medium mt-0.5">{employee.shift}</dd></div>
                <div><dt className="text-xs text-slate-500">Date of Joining</dt><dd className="font-mono font-medium mt-0.5 flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-slate-400" /> {employee.hireDate}</dd></div>
                <div><dt className="text-xs text-slate-500">Monthly Wage / Annual CTC</dt><dd className="font-mono font-medium mt-0.5 tabular-nums">{fmt(monthlyWage)} / {fmt(employee.salary)}</dd></div>
                <div><dt className="text-xs text-slate-500">Aadhaar</dt><dd className="font-mono font-medium mt-0.5">{employee.aadhaar || '—'}</dd></div>
                <div><dt className="text-xs text-slate-500">PAN</dt><dd className="font-mono font-medium mt-0.5">{employee.pan || '—'}</dd></div>
                <div><dt className="text-xs text-slate-500">Blood Group</dt><dd className="font-medium mt-0.5">{employee.bloodGroup || '—'}</dd></div>
                <div><dt className="text-xs text-slate-500">Emergency Contact</dt><dd className="font-mono font-medium mt-0.5">{employee.emergencyContact || '—'}</dd></div>
                <div><dt className="text-xs text-slate-500">PF Number</dt><dd className="font-mono font-medium mt-0.5 break-all">{employee.pfNumber || '—'}</dd></div>
                <div>
                  <dt className="text-xs text-slate-500">ESIC Number</dt>
                  <dd className="font-mono font-medium mt-0.5">
                    {employee.esicNumber || '—'}
                    {employee.esicRevalidationDate ? <span className="block text-[11px] text-slate-500">Revalidate: {employee.esicRevalidationDate}</span> : null}
                  </dd>
                </div>
                <div><dt className="text-xs text-slate-500">Bank Account Details</dt><dd className="font-mono text-xs font-medium mt-0.5">{employee.bankAccountDetails || '—'}{employee.passbookFileName ? <span className="block text-slate-500">Doc: {employee.passbookFileName}</span> : null}</dd></div>
                <div><dt className="text-xs text-slate-500">Skill Cert / Licence</dt><dd className="font-mono text-xs font-medium mt-0.5">{employee.skillCertNumber || '—'}{employee.skillCertValidity ? <span className="block text-slate-500">Valid till: {employee.skillCertValidity}</span> : null}</dd></div>
                <div><dt className="text-xs text-slate-500">Permanent Address</dt><dd className="text-xs font-medium mt-0.5">{employee.permanentAddress || '—'}</dd></div>
                <div><dt className="text-xs text-slate-500">Present Address</dt><dd className="text-xs font-medium mt-0.5">{employee.presentAddress || '—'}</dd></div>
                <div><dt className="text-xs text-slate-500">Reporting Manager</dt><dd className="font-medium mt-0.5">{manager ? <Link to={`/employees/${manager.id}`} className="text-[#E54F38] hover:underline">{manager.name}</Link> : 'Executive / None'}</dd></div>
                <div>
                  <dt className="text-xs text-slate-500">Appointment Letter</dt>
                  <dd className="text-xs font-medium mt-0.5">
                    {employee.appointmentLetterGenerated ? 'Generated' : 'Pending'} ·{' '}
                    {employee.aadhaarOtpAccepted ? 'Aadhaar/OTP Accepted' : 'Awaiting Acceptance'}
                  </dd>
                </div>
              </dl>
              {employee.bio && (
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-500 mb-1">Summary</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{employee.bio}</p>
                </div>
              )}
            </div>

            <div className="space-y-5">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">Additional Benefits</h2>
                <dl className="space-y-2 text-sm">
                  {[
                    { label: 'HRA', on: employee.benefits?.hraEnabled, amt: employee.benefits?.hraAmount },
                    { label: 'Conveyance', on: employee.benefits?.conveyanceEnabled, amt: employee.benefits?.conveyanceAmount },
                    { label: 'Mess charge', on: employee.benefits?.messChargeEnabled, amt: employee.benefits?.messChargeAmount },
                    { label: 'Mobile', on: employee.benefits?.mobileEnabled, amt: employee.benefits?.mobileAmount },
                  ].map((b) => (
                    <div key={b.label} className="flex items-center justify-between">
                      <dt className="text-xs text-slate-600 dark:text-slate-400">{b.label}</dt>
                      <dd className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {b.on ? (b.amt !== undefined ? fmt(b.amt) : 'Included') : '—'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">Recoveries</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-xs text-slate-500">Advance</dt><dd className="font-mono text-xs tabular-nums">{fmt(employee.recoveries?.advance ?? 0)}</dd></div>
                  <div className="flex justify-between"><dt className="text-xs text-slate-500">Fine</dt><dd className="font-mono text-xs tabular-nums">{fmt(employee.recoveries?.fine ?? 0)}</dd></div>
                  <div className="flex justify-between"><dt className="text-xs text-slate-500">Damage</dt><dd className="font-mono text-xs tabular-nums">{fmt(employee.recoveries?.damage ?? 0)}</dd></div>
                  <div className="flex justify-between"><dt className="text-xs text-slate-500">Any other</dt><dd className="font-mono text-xs tabular-nums">{fmt(employee.recoveries?.other ?? 0)}</dd></div>
                </dl>
                {employee.recoveries?.remarks && (
                  <p className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                    Remarks: {employee.recoveries.remarks}
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">Direct Reports ({reports.length})</h2>
                {reports.length === 0 ? (
                  <p className="text-xs text-slate-500">No direct reports assigned.</p>
                ) : (
                  <div className="space-y-2.5">
                    {reports.map((r) => (
                      <Link key={r.id} to={`/employees/${r.id}`} className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <Avatar name={r.name} avatarKey={r.avatarKey} src={r.photoDataUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{r.name}</p>
                          <p className="text-xs text-slate-500 truncate">{r.role}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 overflow-x-auto">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">Social Security Contributions (Estimated Monthly)</h2>
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2 font-semibold">Component</th>
                  <th className="px-3 py-2 font-semibold">Rate</th>
                  <th className="px-3 py-2 font-semibold">Limit / Eligibility</th>
                  <th className="px-3 py-2 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="px-3 py-2.5 font-semibold">ESIC</td>
                  <td className="px-3 py-2.5">Emp 0.75%, Er 3.25%</td>
                  <td className="px-3 py-2.5">Up to ₹807.69/day</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{ss.esicEligible ? `Emp ${fmt(ss.esicEmployee)} / Er ${fmt(ss.esicEmployer)}` : 'Not eligible'}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-semibold">PF</td>
                  <td className="px-3 py-2.5">Emp 12%, Er 13%</td>
                  <td className="px-3 py-2.5">Max wage ₹25,000</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">Emp {fmt(ss.pfEmployee)} / Er {fmt(ss.pfEmployer)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-semibold">Gratuity</td>
                  <td className="px-3 py-2.5">4.81%</td>
                  <td className="px-3 py-2.5">Continuous service of 1 year</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{fmt(ss.gratuity)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-semibold">Bonus</td>
                  <td className="px-3 py-2.5">8.33%</td>
                  <td className="px-3 py-2.5">30 days&apos; attendance (Apr–Mar)</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{fmt(ss.bonus)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-semibold">Leave with wages (LWW)</td>
                  <td className="px-3 py-2.5">5%</td>
                  <td className="px-3 py-2.5">20 days&apos; (Jan–Dec); 180 days continuous</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{fmt(ss.leaveWithWages)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <ComplianceFormatsCard
            employee={employee}
            companyName={state.settings.companyName}
            onDownloaded={(msg) => notify(msg)}
            monthInputId="detail-compliance-month"
          />
        </div>
      )}

      {tab === 'attendance' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {attendanceLogs.length === 0 ? (
            <p className="p-8 text-sm text-slate-500 text-center">No attendance logs recorded for this employee yet.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Check In</th><th className="px-4 py-3">Check Out</th><th className="px-4 py-3">Hours</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attendanceLogs.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-mono">{a.date}</td>
                    <td className="px-4 py-3 font-mono">{a.checkIn}</td>
                    <td className="px-4 py-3 font-mono">{a.checkOut}</td>
                    <td className="px-4 py-3 font-mono">{a.workedHours.toFixed(1)}h</td>
                    <td className="px-4 py-3"><StatusText status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'leave' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {leaves.length === 0 ? (
            <p className="p-8 text-sm text-slate-500 text-center">No leave requests for this employee.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <tr><th className="px-4 py-3">Type</th><th className="px-4 py-3">Dates</th><th className="px-4 py-3">Days</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 font-medium">{l.leaveType}</td>
                    <td className="px-4 py-3 font-mono text-xs">{l.startDate} → {l.endDate}</td>
                    <td className="px-4 py-3 font-mono">{l.days}</td>
                    <td className="px-4 py-3 capitalize"><StatusText status={l.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'assets' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          {assets.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">No company assets assigned.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {assets.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{a.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{a.tag} · {a.category}</p>
                  </div>
                  <StatusText status={a.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Employee Profile">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="ed-role" className="block text-xs font-medium mb-1">Designation</label>
              <input id="ed-role" value={draftRole} onChange={(e) => setDraftRole(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="ed-dept" className="block text-xs font-medium mb-1">Department</label>
              <select id="ed-dept" value={draftDept} onChange={(e) => setDraftDept(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ed-shift" className="block text-xs font-medium mb-1">Shift</label>
              <select id="ed-shift" value={draftShift} onChange={(e) => setDraftShift(e.target.value as ShiftType)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                <option value="Regular Shift">Regular Shift</option>
                <option value="Morning Shift">Morning Shift</option>
                <option value="Evening Shift">Evening Shift</option>
                <option value="Night Shift">Night Shift</option>
              </select>
            </div>
            <div>
              <label htmlFor="ed-phone" className="block text-xs font-medium mb-1">Mobile Number</label>
              <input id="ed-phone" value={draftPhone} onChange={(e) => setDraftPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono" />
            </div>
          </div>
          <div>
            <label htmlFor="ed-loc" className="block text-xs font-medium mb-1">Location</label>
            <input id="ed-loc" value={draftLocation} onChange={(e) => setDraftLocation(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold cursor-pointer">Save Changes</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
