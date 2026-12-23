import { Link } from 'react-router-dom';
import { PineLogo } from '../components/ui';

export function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <PineLogo size={48} />
      <p className="mt-5 font-mono text-sm font-semibold text-[#E54F38]">404</p>
      <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
        The route you tried to visit does not exist in Pine HRMS. Use the sidebar or return to the dashboard.
      </p>
      <Link
        to="/dashboard"
        className="mt-5 inline-flex items-center rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-sm font-semibold px-5 py-2.5 transition-colors"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}
