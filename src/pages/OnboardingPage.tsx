import { useHRMS } from '../context/HRMSContext';
import { Avatar } from '../components/ui';
import { YouTubePlaceholder } from '../components/AdPlaceholder';

export function OnboardingPage() {
  const { state, toggleOnboardingTask } = useHRMS();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Onboarding</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Track new hire checklists, equipment provisioning, and orientation</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.onboarding.map((rec) => {
            const done = rec.tasks.filter((t) => t.done).length;
            const pct = Math.round((done / Math.max(1, rec.tasks.length)) * 100);
            return (
              <div key={rec.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={rec.candidateName} size="md" />
                  <div className="min-w-0">
                    <h2 className="font-semibold text-sm text-slate-900 dark:text-white truncate">{rec.candidateName}</h2>
                    <p className="text-xs text-slate-500 truncate">{rec.role} · {rec.department}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#E54F38]">{rec.stage}</span>
                  <span className="font-mono text-slate-500 tabular-nums">{done}/{rec.tasks.length} tasks ({pct}%)</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-[#E54F38] transition-all duration-300" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-4 space-y-2">
                  {rec.tasks.map((task) => (
                    <label key={task.id} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.done}
                        onChange={() => toggleOnboardingTask(rec.id, task.id)}
                        className="mt-0.5 rounded accent-[#E54F38]"
                      />
                      <span className={task.done ? 'line-through text-slate-400' : ''}>{task.label}</span>
                    </label>
                  ))}
                </div>
                <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] font-mono text-slate-400">
                  Start date: {rec.startDate}
                </p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Orientation Video</h2>
          <YouTubePlaceholder title="Welcome to Northwind Technologies" duration="6:15" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            New hires complete this culture & IT security orientation during week one.
          </p>
        </div>
      </div>
    </div>
  );
}
