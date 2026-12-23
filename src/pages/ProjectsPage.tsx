import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { Modal, StatusText } from '../components/ui';

export function ProjectsPage() {
  const { state, addProject, toggleTaskStatus } = useHRMS();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [client, setClient] = useState('Internal');
  const [dueDate, setDueDate] = useState('2027-03-15');
  const [budgetHours, setBudgetHours] = useState('120');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addProject({
      name: name.trim(),
      client: client.trim() || 'Internal',
      leadId: state.employees[0]?.id ?? 'emp-0',
      status: 'Active',
      dueDate,
      budgetHours: Number(budgetHours) || 100,
    });
    setName('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Projects & Tasks</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Track active initiatives, hours logged, and team deliverables</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer self-start sm:self-center">
          <Plus className="h-4 w-4" /> New Project
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {state.projects.map((p) => {
          const lead = state.employees.find((e) => e.id === p.leadId);
          return (
            <div key={p.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs text-slate-500">{p.client}</span>
                <StatusText status={p.status} />
              </div>
              <h2 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">{p.name}</h2>
              <p className="text-xs text-slate-500 mt-1">Lead: {lead?.name ?? 'Unassigned'} · Due {p.dueDate}</p>
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Progress</span>
                  <span className="font-mono tabular-nums">{p.progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-[#E54F38]" style={{ width: `${p.progress}%` }} />
                </div>
              </div>
              <p className="mt-3 text-xs font-mono text-slate-500 tabular-nums">{p.loggedHours} / {p.budgetHours} hrs logged</p>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Tasks (click status to advance)</h2>
        </div>
        <table className="w-full text-sm text-left min-w-[600px]">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <tr><th className="px-4 py-3">Task</th><th className="px-4 py-3">Assignee</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Due</th><th className="px-4 py-3 text-right">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.tasks.map((t) => {
              const assignee = state.employees.find((e) => e.id === t.assigneeId);
              return (
                <tr key={t.id}>
                  <td className="px-4 py-3 font-medium">{t.title}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{assignee?.name ?? 'Unassigned'}</td>
                  <td className="px-4 py-3"><StatusText status={t.priority} /></td>
                  <td className="px-4 py-3 font-mono text-xs">{t.dueDate}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => toggleTaskStatus(t.id)} className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:border-[#E54F38] cursor-pointer">
                      <StatusText status={t.status} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Project">
        <form onSubmit={handleCreate} className="space-y-4">
          <div><label htmlFor="prj-name" className="block text-xs font-medium mb-1">Project Name *</label><input id="prj-name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="prj-client" className="block text-xs font-medium mb-1">Client / Team</label><input id="prj-client" value={client} onChange={(e) => setClient(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
            <div><label htmlFor="prj-due" className="block text-xs font-medium mb-1">Due Date</label><input id="prj-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          </div>
          <div><label htmlFor="prj-hrs" className="block text-xs font-medium mb-1">Budget Hours</label><input id="prj-hrs" type="number" value={budgetHours} onChange={(e) => setBudgetHours(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] text-white text-xs font-semibold cursor-pointer">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
