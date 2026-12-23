import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';

export function SettingsPage() {
  const { state, theme, toggleTheme, updateSettings, resetDemoData } = useHRMS();
  const [companyName, setCompanyName] = useState(state.settings.companyName);
  const [timezone, setTimezone] = useState(state.settings.timezone);
  const [currency, setCurrency] = useState(state.settings.currency);
  const [workStart, setWorkStart] = useState(state.settings.workStart);
  const [workEnd, setWorkEnd] = useState(state.settings.workEnd);
  const [lateGraceMinutes, setLateGraceMinutes] = useState(String(state.settings.lateGraceMinutes));
  const [emailNotifications, setEmailNotifications] = useState(state.settings.emailNotifications);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      companyName: companyName.trim() || state.settings.companyName,
      timezone,
      currency,
      workStart,
      workEnd,
      lateGraceMinutes: Number(lateGraceMinutes) || 0,
      emailNotifications,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">System Preferences</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Configure company details, working hours, theme, and local storage</p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="st-co" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Company Name</label>
            <input id="st-co" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="st-tz" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Timezone</label>
            <input id="st-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="st-cur" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Currency</label>
            <select id="st-cur" value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <div>
            <label htmlFor="st-grace" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Late Grace Period (min)</label>
            <input id="st-grace" type="number" value={lateGraceMinutes} onChange={(e) => setLateGraceMinutes(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="st-start" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Default Shift Start</label>
            <input id="st-start" type="time" value={workStart} onChange={(e) => setWorkStart(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="st-end" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Default Shift End</label>
            <input id="st-end" type="time" value={workEnd} onChange={(e) => setWorkEnd(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">Interface Theme</p>
            <p className="text-xs text-slate-500">Current mode: <span className="capitalize font-semibold">{theme}</span></p>
          </div>
          <button type="button" onClick={toggleTheme} className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:border-[#E54F38] cursor-pointer">
            Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
          </button>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={emailNotifications} onChange={(e) => setEmailNotifications(e.target.checked)} className="rounded accent-[#E54F38]" />
          Enable approval reminder alerts inside workspace
        </label>

        <div className="flex justify-end pt-2">
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-5 py-2 text-xs font-semibold cursor-pointer">
            <Save className="h-3.5 w-3.5" /> Save Preferences
          </button>
        </div>
      </form>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Reset Local Demo Data</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Restore all sample employees, requests, tickets, and settings stored in this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Data
        </button>
      </div>
    </div>
  );
}
