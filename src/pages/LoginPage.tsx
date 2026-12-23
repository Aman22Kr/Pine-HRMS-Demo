import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { PineLogo } from '../components/ui';

export function LoginPage() {
  const { login } = useHRMS();
  const navigate = useNavigate();

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = login(username, password);
    if (result.ok) {
      navigate('/dashboard');
    } else {
      setError(result.error ?? 'Unable to sign in.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F6] dark:bg-slate-950 flex flex-col items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 26, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[420px] rounded-2xl bg-[#FFF8F6] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-[0_18px_50px_-18px_rgba(15,23,42,0.18)] p-8"
      >
        <div className="flex flex-col items-center text-center">
          <PineLogo size={48} />
          <h1 className="mt-5 font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Welcome to Pine HRMS
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Please sign in to access the dashboard.
          </p>
        </div>

        <div className="mt-6 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 px-4 py-3 text-center text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
          <span className="font-semibold">Demo Credentials</span> — Username:{' '}
          <span className="font-mono font-semibold">admin</span> · Password:{' '}
          <span className="font-mono font-semibold">admin</span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-username" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. admin"
              className="w-full rounded-lg border border-emerald-200 dark:border-slate-700 bg-emerald-50/70 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38] focus:border-[#E54F38] transition"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Password"
                className="w-full rounded-lg border border-emerald-200 dark:border-slate-700 bg-emerald-50/70 dark:bg-slate-800 pl-3.5 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38] focus:border-[#E54F38] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white font-semibold text-sm py-2.5 px-4 shadow-sm transition-colors cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </button>
        </form>

        <p className="mt-5 text-[11px] text-center text-slate-500 dark:text-slate-400">
          Local browser session only — no password is stored in localStorage and no server authentication is performed.
        </p>
      </motion.div>
    </div>
  );
}
