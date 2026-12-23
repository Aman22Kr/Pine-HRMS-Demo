import React, { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import { formatCurrency } from '../utils/hrmsLogic';
import { Modal, StatusText } from '../components/ui';
import type { AssetItem } from '../types/hrms';

export function AssetsPage() {
  const { state, addAsset, updateAssetRequestStatus } = useHRMS();
  const [modalOpen, setModalOpen] = useState(false);
  const [tag, setTag] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetItem['category']>('Laptop');
  const [value, setValue] = useState('1499');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tag.trim() || !name.trim()) return;
    addAsset({
      tag: tag.trim().toUpperCase(),
      name: name.trim(),
      category,
      assignedToId: null,
      status: 'Available',
      purchaseDate: '2026-12-22',
      value: Number(value) || 0,
    });
    setTag('');
    setName('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Assets</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Company hardware inventory and allocation requests</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold cursor-pointer self-start sm:self-center">
          <Plus className="h-4 w-4" /> Add Asset
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[620px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr><th className="px-4 py-3">Tag</th><th className="px-4 py-3">Asset</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Assigned To</th><th className="px-4 py-3 text-right">Value</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.assets.map((a) => {
                const holder = state.employees.find((e) => e.id === a.assignedToId);
                return (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#E54F38]">{a.tag}</td>
                    <td className="px-4 py-3 font-medium">{a.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{a.category}</td>
                    <td className="px-4 py-3 text-xs">{holder?.name ?? 'In Stock'}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{formatCurrency(a.value, state.settings.currency)}</td>
                    <td className="px-4 py-3"><StatusText status={a.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">Allocation Requests</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.assetRequests.map((r) => {
              const emp = state.employees.find((e) => e.id === r.employeeId);
              return (
                <div key={r.id} className="py-3 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{r.assetType}</p>
                    <p className="text-xs text-slate-500">{emp?.name ?? r.employeeId} · {r.reason}</p>
                  </div>
                  {r.status === 'requested' ? (
                    <div className="flex gap-1.5 shrink-0">
                      <button type="button" onClick={() => updateAssetRequestStatus(r.id, 'approved')} aria-label="Approve asset request" className="h-7 w-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center cursor-pointer"><Check className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => updateAssetRequestStatus(r.id, 'rejected')} aria-label="Reject asset request" className="h-7 w-7 rounded-lg bg-red-600 text-white flex items-center justify-center cursor-pointer"><X className="h-3.5 w-3.5" /></button>
                    </div>
                  ) : <StatusText status={r.status} />}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register Asset">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="ast-tag" className="block text-xs font-medium mb-1">Asset Tag *</label><input id="ast-tag" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="LT-1099" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono" /></div>
            <div><label htmlFor="ast-cat" className="block text-xs font-medium mb-1">Category</label><select id="ast-cat" value={category} onChange={(e) => setCategory(e.target.value as AssetItem['category'])} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"><option>Laptop</option><option>Monitor</option><option>Phone</option><option>Accessory</option><option>Access Card</option></select></div>
          </div>
          <div><label htmlFor="ast-name" className="block text-xs font-medium mb-1">Model / Name *</label><input id="ast-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="MacBook Air 15" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
          <div><label htmlFor="ast-val" className="block text-xs font-medium mb-1">Purchase Value (INR)</label><input id="ast-val" type="number" value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#E54F38] text-white text-xs font-semibold cursor-pointer">Save Asset</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
