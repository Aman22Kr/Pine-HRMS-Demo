import { useHRMS } from '../context/HRMSContext';
import { Avatar } from '../components/ui';

export function OffboardingPage() {
  const { state, toggleOffboardingTask } = useHRMS();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Offboarding</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Manage exit workflows, knowledge transfer, and asset clearance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {state.offboarding.map((rec) => {
          const emp = state.employees.find((e) => e.id === rec.employeeId);
          const done = rec.clearance.filter((c) => c.done).length;
          const pct = Math.round((done / Math.max(1, rec.clearance.length)) * 100);
          return (
            <div key={rec.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={emp?.name ?? 'Employee'} size="md" />
                  <div>
                    <h2 className="font-semibold text-base text-slate-900 dark:text-white">{emp?.name ?? rec.employeeId}</h2>
                    <p className="text-xs text-slate-500">{emp?.role} · Reason: {rec.reason}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">{rec.stage}</span>
              </div>
              <div className="mt-4 flex justify-between text-xs text-slate-500">
                <span>Clearance progress</span>
                <span className="font-mono tabular-nums">{done}/{rec.clearance.length} ({pct}%)</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-amber-500 transition-all duration-300" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-4 space-y-2.5">
                {rec.clearance.map((item) => (
                  <label key={item.id} className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => toggleOffboardingTask(rec.id, item.id)}
                      className="rounded accent-[#E54F38]"
                    />
                    <span className={item.done ? 'line-through text-slate-400' : ''}>{item.label}</span>
                  </label>
                ))}
              </div>
              <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-mono text-slate-400">
                Last working day: {rec.lastWorkingDay}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
