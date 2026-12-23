import React, { useState } from 'react';
import { Plus, FileSpreadsheet } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { Avatar, Modal, StatusText } from '../components/ui';
import { AttendanceSheetPanel } from '../components/AttendanceSheetPanel';
import { calculateWorkedHours, DEMO_TODAY } from '../utils/hrmsLogic';
import type { AttendanceStatus, ShiftType } from '../types/hrms';

export function AttendancePage() {
  const {
    state,
    addAttendanceRecord,
    addAttendanceRecordsBulk,
    validateAttendance,
    notify,
  } = useHRMS();

  const [tab, setTab] = useState<'logs' | 'sheet'>('logs');
  const [modalOpen, setModalOpen] = useState(false);

  const [empId, setEmpId] = useState(state.employees[0]?.id ?? 'emp-0');
  const [date, setDate] = useState(DEMO_TODAY);
  const [checkIn, setCheckIn] = useState('09:00');
  const [checkOut, setCheckOut] = useState('17:15');
  const [status, setStatus] = useState<AttendanceStatus>('On Time');
  const [shift, setShift] = useState<ShiftType>('Regular Shift');

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    const workedHours = status === 'Absent' ? 0 : calculateWorkedHours(checkIn, checkOut);
    addAttendanceRecord({
      employeeId: empId,
      date,
      checkIn: status === 'Absent' ? '--:--' : checkIn,
      checkOut: status === 'Absent' ? '--:--' : checkOut,
      workedHours,
      status,
      shift,
      validated: false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Attendance</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Daily check-in logs and monthly Excel attendance sheet &amp; salary calculation
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setTab('sheet')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E54F38]/50 bg-white dark:bg-slate-900 hover:bg-[#FDF1EF] dark:hover:bg-[#E54F38]/10 text-[#E54F38] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Attendance Sheet (Excel)
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" /> Log Attendance
          </button>
        </div>
      </div>

      <div className="flex gap-1.5 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('logs')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer ${tab === 'logs' ? 'border-[#E54F38] text-[#E54F38]' : 'border-transparent text-slate-500'}`}
        >
          Attendance Logs ({state.attendance.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sheet')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer ${tab === 'sheet' ? 'border-[#E54F38] text-[#E54F38]' : 'border-transparent text-slate-500'}`}
        >
          Attendance Sheet &amp; Salary
        </button>
      </div>

      {tab === 'logs' ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[720px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">Check In</th>
                <th className="px-4 py-3">Check Out</th>
                <th className="px-4 py-3">Hours</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Validation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.attendance.map((rec) => {
                const emp = state.employees.find((e) => e.id === rec.employeeId);
                return (
                  <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 flex items-center gap-2.5">
                      <Avatar name={emp?.name ?? 'Employee'} avatarKey={emp?.avatarKey} size="sm" />
                      <span className="font-medium text-slate-900 dark:text-slate-100">{emp?.name ?? rec.employeeId}</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums whitespace-nowrap">{rec.date}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400">{rec.shift}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{rec.checkIn}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{rec.checkOut}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{rec.workedHours.toFixed(1)}h</td>
                    <td className="px-4 py-2.5"><StatusText status={rec.status} /></td>
                    <td className="px-4 py-2.5 text-right">
                      {rec.validated ? (
                        <StatusText status="Validated" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => validateAttendance(rec.id)}
                          className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Validate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <AttendanceSheetPanel
          employees={state.employees}
          currency={state.settings.currency}
          onSyncLogs={(records) => addAttendanceRecordsBulk(records)}
          onNotify={notify}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Attendance Entry">
        <form onSubmit={handleLog} className="space-y-4">
          <div>
            <label htmlFor="att-emp" className="block text-xs font-medium mb-1">Employee</label>
            <select id="att-emp" value={empId} onChange={(e) => setEmpId(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
              {state.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="att-date" className="block text-xs font-medium mb-1">Date</label><input id="att-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
            <div><label htmlFor="att-shift" className="block text-xs font-medium mb-1">Shift</label><select id="att-shift" value={shift} onChange={(e) => setShift(e.target.value as ShiftType)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"><option>Regular Shift</option><option>Morning Shift</option><option>Evening Shift</option><option>Night Shift</option></select></div>
            <div><label htmlFor="att-in" className="block text-xs font-medium mb-1">Check In</label><input id="att-in" type="time" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
            <div><label htmlFor="att-out" className="block text-xs font-medium mb-1">Check Out</label><input id="att-out" type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          </div>
          <div>
            <label htmlFor="att-status" className="block text-xs font-medium mb-1">Status</label>
            <select id="att-status" value={status} onChange={(e) => setStatus(e.target.value as AttendanceStatus)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
              <option>On Time</option><option>Late Arrival</option><option>Early Departure</option><option>Absent</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold cursor-pointer">Save Log</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
