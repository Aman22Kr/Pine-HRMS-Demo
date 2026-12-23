import { Download } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { buildCSV, formatCurrency } from '../utils/hrmsLogic';

export function ReportsPage() {
  const { state, notify } = useHRMS();

  const download = (filename: string, headers: string[], rows: (string | number | boolean)[][]) => {
    const csv = buildCSV(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${filename}.`);
  };

  const reports = [
    {
      title: 'Employee Master Directory',
      description: 'Complete list of employees, badges, roles, departments, shifts, and salaries.',
      count: `${state.employees.length} records`,
      onExport: () =>
        download(
          'pine-hrms-employee-report.csv',
          ['Badge ID', 'Name', 'Department', 'Role', 'Shift', 'Work Mode', 'Hire Date', 'Salary'],
          state.employees.map((e) => [e.badgeId, e.name, e.department, e.role, e.shift, e.workMode, e.hireDate, e.salary])
        ),
    },
    {
      title: 'Attendance Summary',
      description: 'Daily check-in/out logs, worked hours, and punctuality status.',
      count: `${state.attendance.length} logs`,
      onExport: () =>
        download(
          'pine-hrms-attendance-report.csv',
          ['Date', 'Employee', 'Shift', 'Check In', 'Check Out', 'Hours', 'Status'],
          state.attendance.map((a) => [
            a.date,
            state.employees.find((e) => e.id === a.employeeId)?.name ?? a.employeeId,
            a.shift,
            a.checkIn,
            a.checkOut,
            a.workedHours,
            a.status,
          ])
        ),
    },
    {
      title: 'Leave Requests Register',
      description: 'All requested, approved, and rejected leave applications.',
      count: `${state.leaveRequests.length} requests`,
      onExport: () =>
        download(
          'pine-hrms-leave-report.csv',
          ['Employee', 'Type', 'Start', 'End', 'Days', 'Status'],
          state.leaveRequests.map((l) => [
            state.employees.find((e) => e.id === l.employeeId)?.name ?? l.employeeId,
            l.leaveType,
            l.startDate,
            l.endDate,
            l.days,
            l.status,
          ])
        ),
    },
    {
      title: 'Payroll Batch Report',
      description: 'Monthly salary, allowances, deductions, and net disbursement totals.',
      count: `${state.payslips.length} payslips · ${formatCurrency(state.payslips.reduce((s, p) => s + p.netPay, 0), state.settings.currency)}`,
      onExport: () =>
        download(
          'pine-hrms-payroll-report.csv',
          ['Employee', 'Month', 'Basic', 'Allowances', 'Deductions', 'Net Pay', 'Status'],
          state.payslips.map((p) => [
            state.employees.find((e) => e.id === p.employeeId)?.name ?? p.employeeId,
            p.month,
            p.basic,
            p.allowances,
            p.deductions,
            p.netPay,
            p.status,
          ])
        ),
    },
    {
      title: 'Recruitment Pipeline Report',
      description: 'Candidate roster across open roles, experience, ratings, and stage.',
      count: `${state.candidates.length} candidates`,
      onExport: () =>
        download(
          'pine-hrms-recruitment-report.csv',
          ['Candidate', 'Email', 'Position', 'Stage', 'Experience', 'Rating'],
          state.candidates.map((c) => [c.name, c.email, c.position, c.stage, c.experienceYears, c.rating])
        ),
    },
    {
      title: 'Helpdesk Ticket Backlog',
      description: 'Open and overdue tickets grouped by priority and assigned team.',
      count: `${state.tickets.length} tickets`,
      onExport: () =>
        download(
          'pine-hrms-tickets-report.csv',
          ['Code', 'Title', 'Department', 'Priority', 'Status', 'Deadline'],
          state.tickets.map((t) => [t.code, t.title, t.department, t.priority, t.status, t.deadline])
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Reports</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Export live workspace datasets directly as CSV spreadsheets</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {reports.map((r) => (
          <div key={r.title} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">{r.title}</h2>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 flex-1 leading-relaxed">{r.description}</p>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-500">{r.count}</span>
              <button
                type="button"
                onClick={r.onExport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
