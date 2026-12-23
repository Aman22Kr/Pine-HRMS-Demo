import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Car, Laptop } from 'lucide-react';
import { Modal, Avatar, StatusText } from './ui';
import { useHRMS } from '../context/HRMSContext';
import { DEMO_TODAY, getComplianceStatus } from '../utils/hrmsLogic';

export function GlobalSearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useHRMS();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const matchedEmployees = q
    ? state.employees.filter((e) => `${e.name} ${e.role} ${e.department} ${e.badgeId}`.toLowerCase().includes(q)).slice(0, 5)
    : state.employees.slice(0, 4);

  const matchedVehicles = q
    ? state.vehicles
        .filter((v) => `${v.registrationNumber} ${v.make} ${v.model} ${v.pucNumber} ${v.insurancePolicyNumber} ${v.insuranceProvider}`.toLowerCase().includes(q))
        .slice(0, 3)
    : state.vehicles.slice(0, 3);

  const matchedAssets = q
    ? state.assets.filter((a) => `${a.tag} ${a.name} ${a.category}`.toLowerCase().includes(q)).slice(0, 3)
    : state.assets.slice(0, 2);

  const hasResults = matchedEmployees.length > 0 || matchedVehicles.length > 0 || matchedAssets.length > 0;

  return (
    <Modal open={open} onClose={onClose} title="Quick Search" subtitle="Find employees, fleet vehicles, and company assets">
      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, department, registration #, PUC #, policy #, or asset tag..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
        />
      </div>

      {!hasResults ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
          No records match "{query}".
        </p>
      ) : (
        <div className="mt-5 space-y-5">
          {matchedEmployees.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> Employees
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {matchedEmployees.map((emp) => (
                  <Link
                    key={emp.id}
                    to={`/employees/${emp.id}`}
                    onClick={onClose}
                    className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Avatar name={emp.name} avatarKey={emp.avatarKey} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{emp.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {emp.role} · {emp.department}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-slate-400">{emp.badgeId}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {matchedVehicles.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5" /> Fleet Vehicles
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {matchedVehicles.map((v) => {
                  const pucStatus = getComplianceStatus(v.pucExpiryDate, DEMO_TODAY);
                  const insStatus = getComplianceStatus(v.insuranceExpiryDate, DEMO_TODAY);
                  const worst =
                    pucStatus === 'Expired' || insStatus === 'Expired'
                      ? 'Expired'
                      : pucStatus === 'Expiring Soon' || insStatus === 'Expiring Soon'
                        ? 'Expiring Soon'
                        : 'Valid';
                  return (
                    <Link
                      key={v.id}
                      to="/vehicles"
                      onClick={onClose}
                      className="flex items-center justify-between gap-2 py-2 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-mono font-semibold text-[#E54F38] mr-2">{v.registrationNumber}</span>
                        <span className="text-sm text-slate-900 dark:text-slate-100">{v.make} {v.model}</span>
                      </div>
                      <StatusText status={worst} />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {matchedAssets.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                <Laptop className="h-3.5 w-3.5" /> Company Assets
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {matchedAssets.map((a) => (
                  <Link
                    key={a.id}
                    to="/assets"
                    onClick={onClose}
                    className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-mono font-semibold text-slate-500 mr-2">{a.tag}</span>
                      <span className="text-sm text-slate-900 dark:text-slate-100">{a.name}</span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 ml-2">{a.status}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Instant client-side search</span>
            <Link to="/vehicles" onClick={onClose} className="text-[#E54F38] hover:underline font-medium">
              Open Fleet Vehicles
            </Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
