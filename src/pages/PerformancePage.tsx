import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { Avatar, Modal, StatusText } from '../components/ui';

export function PerformancePage() {
  const { state, updateObjectiveProgress, addObjective } = useHRMS();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [ownerId, setOwnerId] = useState(state.employees[0]?.id ?? 'emp-0');
  const [quarter, setQuarter] = useState('Q1 2027');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addObjective({
      title: title.trim(),
      ownerId,
      quarter,
      progress: 0,
      status: 'Behind',
      keyResults: [{ id: `kr-${Date.now()}`, label: 'Primary milestone completion', current: 0, target: 100, unit: '%' }],
    });
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Performance</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Objectives, key results, and 360 degree peer feedback</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer self-start sm:self-center">
          <Plus className="h-4 w-4" /> New Objective
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 space-y-4">
          {state.objectives.map((obj) => {
            const owner = state.employees.find((e) => e.id === obj.ownerId);
            return (
              <div key={obj.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">{obj.quarter} · Owner: {owner?.name ?? 'Team'}</p>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">{obj.title}</h2>
                  </div>
                  <StatusText status={obj.status} />
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500">Adjust overall progress</span>
                    <span className="font-mono font-bold tabular-nums">{obj.progress}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={obj.progress}
                    aria-label={`Progress for ${obj.title}`}
                    onChange={(e) => updateObjectiveProgress(obj.id, Number(e.target.value))}
                    className="w-full accent-[#E54F38] cursor-pointer"
                  />
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {obj.keyResults.map((kr) => (
                    <div key={kr.id} className="flex justify-between">
                      <span>{kr.label}</span>
                      <span className="font-mono tabular-nums">{kr.current} / {kr.target} {kr.unit}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">360 Feedback</h2>
          <div className="space-y-4">
            {state.feedback.map((fb) => {
              const from = state.employees.find((e) => e.id === fb.fromEmployeeId);
              const to = state.employees.find((e) => e.id === fb.toEmployeeId);
              return (
                <div key={fb.id} className="border-b border-slate-100 dark:border-slate-800 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <Avatar name={to?.name ?? 'Employee'} avatarKey={to?.avatarKey} size="xs" />
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{to?.name}</p>
                    <span className="ml-auto font-mono text-xs text-[#E54F38]">{fb.rating}/5</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">{fb.comment}</p>
                  <p className="text-[11px] text-slate-400 mt-1">From {from?.name} · {fb.date}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Objective">
        <form onSubmit={handleAdd} className="space-y-4">
          <div><label htmlFor="obj-title" className="block text-xs font-medium mb-1">Objective *</label><input id="obj-title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="obj-owner" className="block text-xs font-medium mb-1">Owner</label><select id="obj-owner" value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">{state.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
            <div><label htmlFor="obj-q" className="block text-xs font-medium mb-1">Quarter</label><input id="obj-q" value={quarter} onChange={(e) => setQuarter(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] text-white text-xs font-semibold cursor-pointer">Add Objective</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
