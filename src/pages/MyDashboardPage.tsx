import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Square, Calendar, CheckSquare, ArrowLeft, Clock } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { Avatar, StatusText } from '../components/ui';

function formatElapsed(startTs: number | null, nowTs: number): string {
  if (startTs === null) return '00:00:00';
  const secs = Math.max(0, Math.floor((nowTs - startTs) / 1000));
  const h = String(Math.floor(secs / 3600)).padStart(2, '0');
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function MyDashboardPage() {
  const { state, session, checkedInAt, toggleCheckIn, toggleTaskStatus } = useHRMS();
  const [nowTs, setNowTs] = useState(Date.now());

  useEffect(() => {
    if (checkedInAt === null) return;
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [checkedInAt]);

  const myBalance = state.leaveBalances[0] ?? { annual: 14, sick: 8, casual: 5, paid: 6 };
  const myTasks = state.tasks.slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link to="/dashboard" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#E54F38] mb-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Company Dashboard
          </Link>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">My Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#E54F38]" />
            {formatElapsed(checkedInAt, nowTs)}
          </div>
          <button
            type="button"
            onClick={toggleCheckIn}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer ${
              checkedInAt ? 'bg-slate-800 hover:bg-slate-900 dark:bg-slate-700' : 'bg-[#E54F38] hover:bg-[#CF422C]'
            }`}
          >
            {checkedInAt ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {checkedInAt ? 'Check Out' : 'Check In'}
          </button>
        </div>
      </div>

      {/* Welcome card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={session?.displayName ?? 'Ananya Sharma'} avatarKey="mallika" size="xl" />
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {session?.displayName ?? 'Ananya Sharma'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              VP of People & HR · Human Resources · Bengaluru, KA
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {checkedInAt ? 'Currently clocked in (saved in localStorage)' : 'Not clocked in yet today'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/leave" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#E54F38]">
            Apply Leave
          </Link>
          <Link to="/vehicles" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#E54F38]">
            Fleet Vehicles
          </Link>
        </div>
      </div>

      {/* Leave Balances */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Annual Leave', value: myBalance.annual, unit: 'days left' },
          { label: 'Sick Leave', value: myBalance.sick, unit: 'days left' },
          { label: 'Casual Leave', value: myBalance.casual, unit: 'days left' },
          { label: 'Paid Leave', value: myBalance.paid, unit: 'days left' },
        ].map((b) => (
          <div key={b.label} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{b.label}</p>
            <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">{b.value}</p>
            <p className="text-xs text-slate-400 mt-1">{b.unit}</p>
          </div>
        ))}
      </div>

      {/* Tasks & Holidays */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
            <CheckSquare className="h-4 w-4 text-[#E54F38]" /> Active Tasks
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {myTasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{t.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Due {t.dueDate} · {t.priority}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleTaskStatus(t.id)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:border-[#E54F38] cursor-pointer"
                >
                  <StatusText status={t.status} />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
            <Calendar className="h-4 w-4 text-[#E54F38]" /> Upcoming Holidays
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.holidays.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{h.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{h.type} holiday</p>
                </div>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">{h.date}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
