import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { getDaysOverdue } from '../utils/hrmsLogic';
import { DEPARTMENTS } from '../data/seedData';
import { Modal, StatusText } from '../components/ui';
import type { TicketPriority } from '../types/hrms';

export function TicketsPage() {
  const { state, addTicket } = useHRMS();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'overdue' | 'High' | 'Medium' | 'Low'>(
    searchParams.get('filter') === 'overdue' ? 'overdue' : 'all'
  );
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [department, setDepartment] = useState('IT Support');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [deadline, setDeadline] = useState('2026-12-30');

  const tickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tickets.filter((t) => {
      if (filter === 'overdue' && (t.status === 'Closed' || getDaysOverdue(t.deadline) === 0)) return false;
      if (['High', 'Medium', 'Low'].includes(filter) && t.priority !== filter) return false;
      if (q && !`${t.code} ${t.title} ${t.department}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.tickets, search, filter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTicket({
      title: title.trim(),
      description: description.trim() || 'Submitted via Pine HRMS helpdesk.',
      requesterId: state.employees[0]?.id ?? 'emp-0',
      assigneeId: state.employees[1]?.id ?? 'emp-1',
      department,
      priority,
      status: 'New',
      deadline,
    });
    setTitle('');
    setDescription('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Helpdesk Tickets</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Internal HR, IT, payroll, and facilities support queue</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tickets..." className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm" />
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer">
            <Plus className="h-4 w-4" /> New Ticket
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'overdue', 'High', 'Medium', 'Low'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
              filter === f
                ? 'bg-[#E54F38] text-white border-[#E54F38]'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {f === 'all' ? 'All Tickets' : f}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {tickets.map((t) => {
          const overdueDays = t.status !== 'Closed' ? getDaysOverdue(t.deadline) : 0;
          const req = state.employees.find((e) => e.id === t.requesterId);
          const asg = state.employees.find((e) => e.id === t.assigneeId);
          return (
            <Link key={t.id} to={`/tickets/${t.id}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  <span className="font-mono text-[#E54F38] mr-2">{t.code}</span>
                  {t.title}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.department} · Requested by {req?.name ?? 'Employee'} · Assigned to {asg?.name ?? 'Unassigned'}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs shrink-0">
                {overdueDays > 0 && <span className="font-mono font-semibold text-red-600 dark:text-red-400 tabular-nums">{overdueDays}d overdue</span>}
                <StatusText status={t.priority} />
                <StatusText status={t.status} />
              </div>
            </Link>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Support Ticket">
        <form onSubmit={handleCreate} className="space-y-4">
          <div><label htmlFor="tk-title" className="block text-xs font-medium mb-1">Title *</label><input id="tk-title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div><label htmlFor="tk-desc" className="block text-xs font-medium mb-1">Description</label><textarea id="tk-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label htmlFor="tk-dept" className="block text-xs font-medium mb-1">Department</label><select id="tk-dept" value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs">{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></div>
            <div><label htmlFor="tk-prio" className="block text-xs font-medium mb-1">Priority</label><select id="tk-prio" value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs"><option>High</option><option>Medium</option><option>Low</option></select></div>
            <div><label htmlFor="tk-due" className="block text-xs font-medium mb-1">Deadline</label><input id="tk-due" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] text-white text-xs font-semibold cursor-pointer">Submit Ticket</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
