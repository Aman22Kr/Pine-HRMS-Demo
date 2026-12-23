import React, { useMemo, useState } from 'react';
import { Search, Plus, LayoutGrid, List, ChevronRight, ChevronLeft } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { Avatar, Modal } from '../components/ui';
import { DEPARTMENTS } from '../data/seedData';
import type { CandidateStage } from '../types/hrms';

const STAGES: CandidateStage[] = ['Applied', 'Initial', 'Technical Test', 'Interview', 'Offer', 'Hired', 'Rejected'];

export function RecruitmentPage() {
  const { state, moveCandidateStage, addCandidate, addJobOpening } = useHRMS();
  const [selectedJobId, setSelectedJobId] = useState(state.jobs[0]?.id ?? 'job-1');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [candidateModal, setCandidateModal] = useState(false);
  const [jobModal, setJobModal] = useState(false);

  // Add candidate form
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candPhone, setCandPhone] = useState('+1 512 555 ');
  const [candExp, setCandExp] = useState('4');
  const [candError, setCandError] = useState('');

  // Add job form
  const [jobTitle, setJobTitle] = useState('');
  const [jobDept, setJobDept] = useState('Engineering');
  const [jobOpenings, setJobOpenings] = useState('2');

  const activeJob = state.jobs.find((j) => j.id === selectedJobId) ?? state.jobs[0];

  const jobCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.candidates.filter((c) => {
      if (c.jobId !== activeJob?.id) return false;
      if (q && !`${c.name} ${c.email} ${c.position} ${c.stage}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.candidates, activeJob?.id, search]);

  const handleAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candName.trim() || !candEmail.trim() || !activeJob) {
      setCandError('Candidate name and email are required.');
      return;
    }
    addCandidate({
      jobId: activeJob.id,
      name: candName.trim(),
      email: candEmail.trim(),
      phone: candPhone.trim(),
      position: activeJob.title.replace(' Hiring', ''),
      stage: 'Applied',
      rating: 4,
      experienceYears: Number(candExp) || 3,
    });
    setCandName('');
    setCandEmail('');
    setCandError('');
    setCandidateModal(false);
  };

  const handleAddJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim()) return;
    addJobOpening({
      title: jobTitle.trim(),
      department: jobDept,
      location: 'Hybrid',
      openings: Number(jobOpenings) || 1,
      status: 'Open',
      hiringManager: 'Mallika Rahman',
    });
    setJobTitle('');
    setJobModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Pipeline</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track open recruitments and move candidates across hiring stages
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none sm:w-56">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidates..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <button type="button" onClick={() => setViewMode('kanban')} aria-label="Kanban board view" className={`p-2 cursor-pointer ${viewMode === 'kanban' ? 'bg-[#FDF1EF] text-[#E54F38]' : 'text-slate-500'}`}>
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setViewMode('list')} aria-label="List table view" className={`p-2 cursor-pointer ${viewMode === 'list' ? 'bg-[#FDF1EF] text-[#E54F38]' : 'text-slate-500'}`}>
              <List className="h-4 w-4" />
            </button>
          </div>
          <button type="button" onClick={() => setJobModal(true)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#E54F38] cursor-pointer whitespace-nowrap">
            New Opening
          </button>
          <button type="button" onClick={() => setCandidateModal(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
            <Plus className="h-4 w-4" /> Add Candidate
          </button>
        </div>
      </div>

      {/* Job tabs (matching Horilla pipeline tabs) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex flex-wrap gap-2">
        {state.jobs.map((job) => {
          const count = state.candidates.filter((c) => c.jobId === job.id).length;
          const active = job.id === activeJob?.id;
          return (
            <button
              key={job.id}
              type="button"
              onClick={() => setSelectedJobId(job.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#FDF1EF] dark:bg-[#E54F38]/15 border-[#E54F38]/40 text-[#E54F38]'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <span className="h-5 min-w-[20px] px-1 rounded-full bg-[#E54F38] text-white font-mono text-[10px] flex items-center justify-center tabular-nums">
                {count}
              </span>
              {job.title}
            </button>
          );
        })}
      </div>

      {/* Active Job summary strip */}
      {activeJob && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">{activeJob.title}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {activeJob.department} · {activeJob.location} · Lead: {activeJob.hiringManager}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-mono text-slate-700 dark:text-slate-300">
            <span className="tabular-nums">{activeJob.filled} / {activeJob.openings} Filled</span>
            <div className="w-24 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(100, (activeJob.filled / Math.max(1, activeJob.openings)) * 100)}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Pipeline view */}
      {viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-3">
          <div className="flex gap-4 min-w-max">
            {STAGES.map((stage, stageIdx) => {
              const items = jobCandidates.filter((c) => c.stage === stage);
              return (
                <div key={stage} className="w-[272px] shrink-0 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 p-3 flex flex-col">
                  <div className="flex items-center justify-between mb-3 px-1">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#E54F38] text-white px-3 py-1 text-xs font-semibold">
                      <span className="font-mono h-4 min-w-[16px] px-1 rounded-full bg-white text-[#E54F38] text-[10px] flex items-center justify-center tabular-nums">
                        {items.length}
                      </span>
                      {stage}
                    </div>
                  </div>
                  <div className="space-y-2.5 flex-1">
                    {items.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                        No candidates
                      </p>
                    ) : (
                      items.map((cand) => (
                        <div key={cand.id} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={cand.name} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{cand.name}</p>
                              <p className="text-[11px] text-slate-500 truncate">{cand.experienceYears} yrs exp · Rating {cand.rating}/5</p>
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate">{cand.email}</p>
                          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <button
                              type="button"
                              disabled={stageIdx === 0}
                              onClick={() => moveCandidateStage(cand.id, STAGES[stageIdx - 1])}
                              aria-label={`Move ${cand.name} to previous stage`}
                              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500 hover:text-[#E54F38] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" /> Back
                            </button>
                            <button
                              type="button"
                              disabled={stageIdx === STAGES.length - 1}
                              onClick={() => moveCandidateStage(cand.id, STAGES[stageIdx + 1])}
                              aria-label={`Move ${cand.name} to next stage`}
                              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#E54F38] hover:underline disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              Advance <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[680px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr><th className="px-4 py-3">Candidate</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Experience</th><th className="px-4 py-3">Rating</th><th className="px-4 py-3">Stage</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {jobCandidates.map((cand) => (
                <tr key={cand.id}>
                  <td className="px-4 py-3 font-medium flex items-center gap-2.5"><Avatar name={cand.name} size="sm" />{cand.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{cand.email}</td>
                  <td className="px-4 py-3 font-mono text-xs">{cand.experienceYears} yrs</td>
                  <td className="px-4 py-3 font-mono text-xs">{cand.rating}/5</td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Change stage for ${cand.name}`}
                      value={cand.stage}
                      onChange={(e) => moveCandidateStage(cand.id, e.target.value as CandidateStage)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs"
                    >
                      {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={candidateModal} onClose={() => setCandidateModal(false)} title="Add Candidate" subtitle={activeJob?.title}>
        <form onSubmit={handleAddCandidate} className="space-y-4">
          <div><label htmlFor="c-name" className="block text-xs font-medium mb-1">Full Name *</label><input id="c-name" value={candName} onChange={(e) => setCandName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div><label htmlFor="c-email" className="block text-xs font-medium mb-1">Email *</label><input id="c-email" type="email" value={candEmail} onChange={(e) => setCandEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="c-phone" className="block text-xs font-medium mb-1">Phone</label><input id="c-phone" value={candPhone} onChange={(e) => setCandPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
            <div><label htmlFor="c-exp" className="block text-xs font-medium mb-1">Years Experience</label><input id="c-exp" type="number" min="0" value={candExp} onChange={(e) => setCandExp(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono" /></div>
          </div>
          {candError && <p className="text-xs text-red-600">{candError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCandidateModal(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] text-white text-xs font-semibold cursor-pointer">Add Candidate</button>
          </div>
        </form>
      </Modal>

      <Modal open={jobModal} onClose={() => setJobModal(false)} title="Create Job Opening">
        <form onSubmit={handleAddJob} className="space-y-4">
          <div><label htmlFor="j-title" className="block text-xs font-medium mb-1">Opening Title *</label><input id="j-title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Product Designer Hiring" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="j-dept" className="block text-xs font-medium mb-1">Department</label><select id="j-dept" value={jobDept} onChange={(e) => setJobDept(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></div>
            <div><label htmlFor="j-open" className="block text-xs font-medium mb-1">Positions</label><input id="j-open" type="number" min="1" value={jobOpenings} onChange={(e) => setJobOpenings(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setJobModal(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] text-white text-xs font-semibold cursor-pointer">Create Opening</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
