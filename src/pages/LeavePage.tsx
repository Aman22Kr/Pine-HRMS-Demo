import React, { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { Avatar, Modal, StatusText } from '../components/ui';
import type { LeaveRequest } from '../types/hrms';

export function LeavePage() {
  const { state, addLeaveRequest, updateLeaveStatus } = useHRMS();
  const [filter, setFilter] = useState<'all' | 'requested' | 'approved' | 'rejected'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [empId, setEmpId] = useState(state.employees[0]?.id ?? 'emp-0');
  const [leaveType, setLeaveType] = useState<LeaveRequest['leaveType']>('Casual Leave');
  const [startDate, setStartDate] = useState('2026-12-28');
  const [endDate, setEndDate] = useState('2026-12-29');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const filtered = state.leaveRequests.filter((r) => (filter === 'all' ? true : r.status === filter));

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please enter a brief reason for the leave request.');
      return;
    }
    const diff = Math.max(1, Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86400000) + 1);
    addLeaveRequest({
      employeeId: empId,
      leaveType,
      startDate,
      endDate,
      days: Number.isNaN(diff) ? 1 : diff,
      reason: reason.trim(),
    });
    setReason('');
    setError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Leave Management</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Review leave requests, balances, and upcoming public holidays</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer self-start sm:self-center"
        >
          <Plus className="h-4 w-4" /> Apply Leave
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'requested', 'approved', 'rejected'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
              filter === status
                ? 'bg-[#E54F38] text-white border-[#E54F38]'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {status} ({status === 'all' ? state.leaveRequests.length : state.leaveRequests.filter((r) => r.status === status).length})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[640px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Days</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((req) => {
                const emp = state.employees.find((e) => e.id === req.employeeId);
                return (
                  <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={emp?.name ?? 'Employee'} avatarKey={emp?.avatarKey} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{emp?.name ?? req.employeeId}</p>
                          <p className="text-xs text-slate-500 truncate max-w-[180px]">{req.reason}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">{req.leaveType}</td>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{req.startDate} → {req.endDate}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">{req.days}</td>
                    <td className="px-4 py-3 capitalize"><StatusText status={req.status} /></td>
                    <td className="px-4 py-3">
                      {req.status === 'requested' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => updateLeaveStatus(req.id, 'approved')} aria-label={`Approve leave for ${emp?.name}`} className="h-8 w-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer"><Check className="h-4 w-4" /></button>
                          <button type="button" onClick={() => updateLeaveStatus(req.id, 'rejected')} aria-label={`Reject leave for ${emp?.name}`} className="h-8 w-8 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center justify-center cursor-pointer"><X className="h-4 w-4" /></button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 block text-right">Processed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">Public Holidays</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.holidays.map((h) => (
              <div key={h.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">{h.name}</p>
                  <p className="text-xs text-slate-500">{h.type}</p>
                </div>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">{h.date}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Apply Leave Request">
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label htmlFor="lv-emp" className="block text-xs font-medium mb-1">Employee</label>
            <select id="lv-emp" value={empId} onChange={(e) => setEmpId(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
              {state.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lv-type" className="block text-xs font-medium mb-1">Leave Type</label>
            <select id="lv-type" value={leaveType} onChange={(e) => setLeaveType(e.target.value as LeaveRequest['leaveType'])} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
              <option>Casual Leave</option><option>Sick Leave</option><option>Annual Leave</option><option>Paid Leave</option><option>Unpaid Leave</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="lv-start" className="block text-xs font-medium mb-1">Start Date</label><input id="lv-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
            <div><label htmlFor="lv-end" className="block text-xs font-medium mb-1">End Date</label><input id="lv-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          </div>
          <div>
            <label htmlFor="lv-reason" className="block text-xs font-medium mb-1">Reason *</label>
            <textarea id="lv-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold cursor-pointer">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
