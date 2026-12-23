import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid,
  Users,
  Clock,
  CalendarX2,
  Wallet,
  LogOut,
  Laptop,
  Car,
  Settings,
  Sun,
  Moon,
  Bell,
  Search,
  Lock,
  Unlock,
  Menu,
  X,
  ChevronRight,
  Building2,
  UserCircle,
} from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { PineLogo, Avatar, ToastContainer } from './ui';
import { GlobalSearchModal } from './GlobalSearchModal';
import { STORAGE_KEYS, safeReadStorage, safeWriteStorage } from '../utils/storage';

interface NavEntry {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefixes?: string[];
}

const NAV_ITEMS: NavEntry[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutGrid, matchPrefixes: ['/', '/dashboard', '/my-dashboard'] },
  { label: 'Employee', to: '/employees', icon: Users },
  { label: 'Attendance', to: '/attendance', icon: Clock },
  { label: 'Leave', to: '/leave', icon: CalendarX2 },
  { label: 'Payroll', to: '/payroll', icon: Wallet },
  { label: 'Assets', to: '/assets', icon: Laptop },
  { label: 'Vehicles', to: '/vehicles', icon: Car },
];

function getBreadcrumbs(pathname: string): { label: string; to?: string }[] {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0 || parts[0] === 'dashboard') {
    return [{ label: 'Pine HRMS', to: '/dashboard' }];
  }
  const map: Record<string, string> = {
    'my-dashboard': 'My Dashboard',
    employees: 'Employees',
    attendance: 'Attendance',
    leave: 'Leave',
    payroll: 'Payroll',
    assets: 'Assets',
    vehicles: 'Vehicles',
    settings: 'Settings',
  };
  const crumbs: { label: string; to?: string }[] = [{ label: 'Pine HRMS', to: '/dashboard' }];
  if (map[parts[0]]) {
    crumbs.push({ label: map[parts[0]], to: parts.length > 1 ? `/${parts[0]}` : undefined });
  }
  if (parts.length > 1) {
    crumbs.push({ label: parts[1] });
  }
  return crumbs;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { session, logout, theme, toggleTheme, state, markAllNotificationsRead, clearNotifications } = useHRMS();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarLocked, setSidebarLocked] = useState<boolean>(() =>
    safeReadStorage<boolean>(STORAGE_KEYS.SIDEBAR_LOCKED, true)
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [demoNoticeDismissed, setDemoNoticeDismissed] = useState<boolean>(() =>
    safeReadStorage<boolean>(STORAGE_KEYS.DISMISSED_NOTICE, false)
  );

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleLock = () => {
    setSidebarLocked((prev) => {
      const next = !prev;
      safeWriteStorage(STORAGE_KEYS.SIDEBAR_LOCKED, next);
      return next;
    });
  };

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const breadcrumbs = getBreadcrumbs(location.pathname);

  const renderSidebarContent = (compact: boolean) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className={`flex items-center gap-2.5 px-3.5 py-4 border-b border-slate-100 dark:border-slate-800 ${compact ? 'justify-center' : 'justify-between'}`}>
        <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <PineLogo size={32} />
          {!compact && (
            <div className="min-w-0">
              <p className="font-display font-bold text-[15px] leading-tight text-slate-900 dark:text-white truncate">
                Pine HRMS
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {state.settings.companyName}
              </p>
            </div>
          )}
        </Link>
        {!compact && (
          <button
            type="button"
            onClick={toggleLock}
            aria-label={sidebarLocked ? 'Collapse sidebar' : 'Expand sidebar'}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            {sidebarLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isMatch =
            item.to === '/dashboard'
              ? location.pathname === '/' || location.pathname === '/dashboard'
              : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={compact ? item.label : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                compact ? 'justify-center px-2' : ''
              } ${
                isMatch
                  ? 'bg-[#E54F38] text-white shadow-sm'
                  : 'bg-[#F3F4F6]/80 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700/70'
              }`}
            >
              <Icon className="h-[17px] w-[17px] shrink-0" />
              {!compact && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer note */}
      <div className="px-3.5 py-3 border-t border-slate-100 dark:border-slate-800 text-center">
        {compact ? (
          <button
            type="button"
            onClick={toggleLock}
            aria-label="Expand sidebar"
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Pine HRMS · Static Demo
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F6F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 z-30 ${
          sidebarLocked ? 'w-[240px]' : 'w-[72px]'
        }`}
      >
        {renderSidebarContent(!sidebarLocked)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="relative w-[260px] max-w-[82vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-xl z-10 flex flex-col"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="absolute right-2.5 top-3.5 h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebarContent(false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-10 w-10 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
                  {crumb.to ? (
                    <Link
                      to={crumb.to}
                      className="text-slate-500 dark:text-slate-400 hover:text-[#E54F38] transition-colors whitespace-nowrap truncate"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-[#E54F38] whitespace-nowrap truncate">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search"
              className="h-9 w-9 rounded-full bg-[#FDF1EF] dark:bg-slate-800 text-[#E54F38] hover:bg-[#FCE0DB] dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-9 w-9 rounded-full bg-[#FDF1EF] dark:bg-slate-800 text-[#E54F38] hover:bg-[#FCE0DB] dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/settings"
              aria-label="System settings"
              className="hidden sm:flex h-9 w-9 rounded-full bg-[#FDF1EF] dark:bg-slate-800 text-[#E54F38] hover:bg-[#FCE0DB] dark:hover:bg-slate-700 items-center justify-center transition-colors"
            >
              <Settings className="h-4 w-4" />
            </Link>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Open notifications"
                className="relative h-9 w-9 rounded-full bg-[#FDF1EF] dark:bg-slate-800 text-[#E54F38] hover:bg-[#FCE0DB] dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[#E54F38] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Notifications</h3>
                      <div className="flex items-center gap-2 text-xs">
                        <button type="button" onClick={markAllNotificationsRead} className="text-[#E54F38] hover:underline cursor-pointer">
                          Mark read
                        </button>
                        <button type="button" onClick={clearNotifications} className="text-slate-500 hover:underline cursor-pointer">
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {state.notifications.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">No notifications</p>
                      ) : (
                        state.notifications.map((n) => (
                          <Link
                            key={n.id}
                            to={n.link}
                            onClick={() => setNotifOpen(false)}
                            className={`block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${!n.read ? 'bg-[#FDF1EF]/60 dark:bg-[#E54F38]/10' : ''}`}
                          >
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{n.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{n.description}</p>
                            <p className="text-[11px] text-slate-400 mt-1">{n.time}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile dropdown */}
            <div className="relative pl-1" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Open account menu"
              >
                <Avatar name={session?.displayName ?? 'Ananya Sharma'} avatarKey="mallika" size="sm" />
                <div className="hidden md:block text-left">
                  <p className="text-[13px] font-semibold leading-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {session?.displayName ?? 'Ananya Sharma'}
                  </p>
                  <p className="text-[11px] leading-tight text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {session?.role ?? 'HR Administrator'}
                  </p>
                </div>
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-2 z-40"
                  >
                    <Link to="/my-dashboard" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <UserCircle className="h-4 w-4 text-slate-400" /> My Dashboard
                    </Link>
                    <Link to="/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <Building2 className="h-4 w-4 text-slate-400" /> Company Settings
                    </Link>
                    <hr className="my-1.5 border-slate-100 dark:border-slate-800" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                        navigate('/login');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>

          {/* Dismissible local demo notice (compact) */}
          {!demoNoticeDismissed && (
            <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
              <p>
                <span className="font-semibold text-slate-900 dark:text-slate-100">Pine HRMS Local Demo:</span>{' '}
                Changes are saved in this browser using localStorage and do not sync to a server.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDemoNoticeDismissed(true);
                  safeWriteStorage(STORAGE_KEYS.DISMISSED_NOTICE, true);
                }}
                aria-label="Dismiss local demo notice"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Clean Footer */}
          <footer className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <p>© {new Date().getFullYear()} Pine HRMS · {state.settings.companyName}</p>
            <div className="flex items-center gap-4">
              <Link to="/employees" className="hover:text-[#E54F38] transition-colors">Employees</Link>
              <Link to="/vehicles" className="hover:text-[#E54F38] transition-colors">Vehicles</Link>
              <Link to="/settings" className="hover:text-[#E54F38] transition-colors">Preferences</Link>
            </div>
          </footer>
        </main>
      </div>

      {/* Global Search */}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      <ToastContainer />
    </div>
  );
}
