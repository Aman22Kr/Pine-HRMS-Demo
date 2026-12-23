import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { EmptyState, StatusText } from '../components/ui';
import { getDaysOverdue } from '../utils/hrmsLogic';
import type { TicketStatus } from '../types/hrms';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { state, updateTicketStatus, addTicketComment } = useHRMS();
  const [comment, setComment] = useState('');

  const ticket = state.tickets.find((t) => t.id === id);
  if (!ticket) {
    return (
      <EmptyState
        title="Ticket not found"
        description="This ticket ID does not exist in your local Pine HRMS workspace."
        actionLabel="Back to Tickets"
        onAction={() => { window.location.hash = '#/tickets'; }}
      />
    );
  }

  const requester = state.employees.find((e) => e.id === ticket.requesterId);
  const assignee = state.employees.find((e) => e.id === ticket.assigneeId);
  const overdueDays = ticket.status !== 'Closed' ? getDaysOverdue(ticket.deadline) : 0;

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    addTicketComment(ticket.id, comment);
    setComment('');
  };

  return (
    <div className="space-y-6">
      <Link to="/tickets" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#E54F38]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Tickets
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-bold text-[#E54F38]">{ticket.code}</span>
              <StatusText status={ticket.priority} />
              <StatusText status={ticket.status} />
              {overdueDays > 0 && <span className="font-mono text-xs font-semibold text-red-600 dark:text-red-400">{overdueDays}d overdue</span>}
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">{ticket.title}</h1>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{ticket.description}</p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Activity & Comments ({ticket.comments.length})</h2>
            <div className="space-y-3">
              {ticket.comments.length === 0 ? (
                <p className="text-xs text-slate-400">No comments yet. Add an update below.</p>
              ) : (
                ticket.comments.map((cm) => (
                  <div key={cm.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-900 dark:text-white">{cm.authorName}</span>
                      <span className="text-slate-400 font-mono">{cm.createdAt}</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{cm.message}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleComment} className="flex gap-2 pt-2">
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a reply or status update..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer">
                <Send className="h-3.5 w-3.5" /> Post
              </button>
            </form>
          </div>
        </div>

        <aside className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-sm">
          <div>
            <label htmlFor="tk-status" className="block text-xs font-medium text-slate-500 mb-1">Status</label>
            <select
              id="tk-status"
              value={ticket.status}
              onChange={(e) => updateTicketStatus(ticket.id, e.target.value as TicketStatus)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-medium"
            >
              <option>New</option><option>In Progress</option><option>On Hold</option><option>Closed</option>
            </select>
          </div>
          <div className="space-y-2.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
            <div className="flex justify-between"><span className="text-slate-500">Department</span><span className="font-medium">{ticket.department}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Requester</span><span className="font-medium">{requester?.name ?? 'Unknown'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Assignee</span><span className="font-medium">{assignee?.name ?? 'Unassigned'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Created</span><span className="font-mono">{ticket.createdDate}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Deadline</span><span className="font-mono">{ticket.deadline}</span></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
