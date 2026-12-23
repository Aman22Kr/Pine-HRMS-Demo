import { Link } from 'react-router-dom';
import { useHRMS } from '../context/HRMSContext';
import { Avatar } from '../components/ui';
import type { Employee } from '../types/hrms';

export function OrgChartPage() {
  const { state } = useHRMS();
  const rootEmployees = state.employees.filter((e) => e.managerId === null);

  const renderNode = (emp: Employee, depth = 0) => {
    const reports = state.employees.filter((e) => e.managerId === emp.id);
    return (
      <div key={emp.id} className="space-y-3">
        <Link
          to={`/employees/${emp.id}`}
          className={`inline-flex items-center gap-3 rounded-xl bg-white dark:bg-slate-900 border px-4 py-3 hover:border-[#E54F38] transition-colors min-w-[260px] ${
            depth === 0 ? 'border-[#E54F38]/60 shadow-sm' : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <Avatar name={emp.name} avatarKey={emp.avatarKey} size="md" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{emp.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{emp.role}</p>
            <p className="text-[11px] text-[#E54F38] font-medium">{emp.department}</p>
          </div>
        </Link>

        {reports.length > 0 && depth < 2 && (
          <div className="pl-6 sm:pl-10 border-l border-slate-200 dark:border-slate-800 space-y-3">
            {reports.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Organization Chart</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Reporting hierarchy across {state.settings.companyName}
        </p>
      </div>

      <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 p-6 overflow-x-auto">
        <div className="space-y-6">
          {rootEmployees.map((root) => renderNode(root, 0))}
        </div>
      </div>
    </div>
  );
}
