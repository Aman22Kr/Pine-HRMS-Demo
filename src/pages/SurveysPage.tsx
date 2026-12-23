import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { Modal, StatusText } from '../components/ui';
import type { Survey } from '../types/hrms';

export function SurveysPage() {
  const { state, addSurvey } = useHRMS();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Survey['category']>('Engagement');
  const [dueDate, setDueDate] = useState('2027-01-31');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addSurvey({
      title: title.trim(),
      category,
      status: 'Active',
      target: state.employees.length,
      dueDate,
      questions: ['Overall satisfaction rating (1–5)?', 'What should we improve next quarter?'],
    });
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Surveys</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Pulse feedback, engagement metrics, and benefits surveys</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer self-start sm:self-center">
          <Plus className="h-4 w-4" /> New Survey
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {state.surveys.map((s) => {
          const pct = Math.round((s.responses / Math.max(1, s.target)) * 100);
          return (
            <div key={s.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs text-slate-500">{s.category}</span>
                <StatusText status={s.status} />
              </div>
              <h2 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">{s.title}</h2>
              <p className="mt-1 text-xs text-slate-500">{s.questions.length} questions · Due {s.dueDate}</p>
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Participation</span>
                  <span className="font-mono tabular-nums">{s.responses}/{s.target} ({pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-[#E54F38]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Survey">
        <form onSubmit={handleCreate} className="space-y-4">
          <div><label htmlFor="sv-title" className="block text-xs font-medium mb-1">Survey Title *</label><input id="sv-title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="sv-cat" className="block text-xs font-medium mb-1">Category</label><select id="sv-cat" value={category} onChange={(e) => setCategory(e.target.value as Survey['category'])} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"><option>Engagement</option><option>Onboarding</option><option>Culture</option><option>Benefits</option></select></div>
            <div><label htmlFor="sv-due" className="block text-xs font-medium mb-1">Due Date</label><input id="sv-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] text-white text-xs font-semibold cursor-pointer">Create Survey</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
