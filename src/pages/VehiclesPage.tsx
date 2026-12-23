import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Download,
  Car,
  ShieldCheck,
  ShieldAlert,
  FileCheck2,
  Wrench,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { useHRMS } from '../context/HRMSContext';
import {
  buildCSV,
  computeVehicleStats,
  DEMO_TODAY,
  formatCurrency,
  getComplianceStatus,
} from '../utils/hrmsLogic';
import { Avatar, EmptyState, Modal, StatusText } from '../components/ui';
import type { Vehicle } from '../types/hrms';

type FormTab = 'info' | 'puc' | 'insurance' | 'other';

type VehicleFormData = Omit<Vehicle, 'id'>;

function createEmptyVehicleForm(): VehicleFormData {
  return {
    registrationNumber: '',
    make: '',
    model: '',
    year: 2026,
    fuelType: 'Petrol',
    color: '',
    chassisNumber: '',
    engineNumber: '',
    odometerKm: 0,
    assignedToId: null,
    currentLocation: '',
    locationUpdatedAt: '',
    status: 'Active',
    pucNumber: '',
    pucIssueDate: DEMO_TODAY,
    pucExpiryDate: '',
    insuranceProvider: '',
    insurancePolicyNumber: '',
    insuranceType: 'Comprehensive',
    insuranceIssueDate: DEMO_TODAY,
    insuranceExpiryDate: '',
    insurancePremium: 0,
    rcExpiryDate: '',
    roadTaxExpiryDate: '',
    permitType: 'Corporate Fleet',
    lastServiceDate: '',
    nextServiceDueDate: '',
    notes: '',
  };
}

function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const refMs = Date.parse(`${DEMO_TODAY}T00:00:00Z`);
  const expMs = Date.parse(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(refMs) || Number.isNaN(expMs)) return null;
  return Math.floor((expMs - refMs) / (1000 * 60 * 60 * 24));
}

function formatDaysDelta(dateStr: string): string {
  const days = daysUntil(dateStr);
  if (days === null) return 'Not set';
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Due today';
  return `${days}d left`;
}

function CompliancePreview({ label, expiryDate }: { label: string; expiryDate: string }) {
  const status = getComplianceStatus(expiryDate, DEMO_TODAY);
  const Icon = status === 'Valid' ? CheckCircle2 : status === 'Expiring Soon' ? AlertTriangle : XCircle;
  const tone =
    status === 'Valid'
      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
      : status === 'Expiring Soon'
        ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
        : 'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-800 dark:text-red-300';

  return (
    <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${tone}`}>
      <span className="flex items-center gap-2 font-medium">
        <Icon className="h-4 w-4 shrink-0" />
        {label} status: <strong>{expiryDate ? status : 'Expiry date required'}</strong>
      </span>
      <span className="font-mono tabular-nums">{expiryDate ? formatDaysDelta(expiryDate) : '—'}</span>
    </div>
  );
}

const INPUT_CLS =
  'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]';

const LABEL_CLS = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1';

export function VehiclesPage() {
  const { state, addVehicle, updateVehicle, deleteVehicle, notify } = useHRMS();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | Vehicle['status']>('All');
  const [fuelFilter, setFuelFilter] = useState<'All' | Vehicle['fuelType']>('All');
  const [complianceFilter, setComplianceFilter] = useState<'All' | 'Attention'>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FormTab>('info');
  const [form, setForm] = useState<VehicleFormData>(createEmptyVehicleForm);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);

  const stats = useMemo(() => computeVehicleStats(state.vehicles, DEMO_TODAY), [state.vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.vehicles.filter((v) => {
      if (statusFilter !== 'All' && v.status !== statusFilter) return false;
      if (fuelFilter !== 'All' && v.fuelType !== fuelFilter) return false;
      if (complianceFilter === 'Attention') {
        const pucBad = getComplianceStatus(v.pucExpiryDate, DEMO_TODAY) !== 'Valid';
        const insBad = getComplianceStatus(v.insuranceExpiryDate, DEMO_TODAY) !== 'Valid';
        const rcBad = Boolean(v.rcExpiryDate) && getComplianceStatus(v.rcExpiryDate, DEMO_TODAY) !== 'Valid';
        const taxBad = Boolean(v.roadTaxExpiryDate) && getComplianceStatus(v.roadTaxExpiryDate, DEMO_TODAY) !== 'Valid';
        if (!pucBad && !insBad && !rcBad && !taxBad) return false;
      }
      if (q) {
        const driver = state.employees.find((e) => e.id === v.assignedToId);
        const hay = `${v.registrationNumber} ${v.make} ${v.model} ${v.pucNumber} ${v.insurancePolicyNumber} ${v.insuranceProvider} ${v.permitType} ${driver?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.vehicles, state.employees, search, statusFilter, fuelFilter, complianceFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(createEmptyVehicleForm());
    setActiveTab('info');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (v: Vehicle, initialTab: FormTab = 'info') => {
    const { id: _id, ...rest } = v;
    void _id;
    setEditingId(v.id);
    setForm({ ...rest });
    setActiveTab(initialTab);
    setFormError('');
    setModalOpen(true);
  };

  const setField = <K extends keyof VehicleFormData>(key: K, value: VehicleFormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.registrationNumber.trim() || !form.make.trim() || !form.model.trim()) {
      setFormError('Registration number, make, and model are required.');
      setActiveTab('info');
      return;
    }

    const payload: VehicleFormData = {
      ...form,
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      make: form.make.trim(),
      model: form.model.trim(),
      color: form.color.trim(),
      chassisNumber: form.chassisNumber.trim().toUpperCase(),
      engineNumber: form.engineNumber.trim().toUpperCase(),
      pucNumber: form.pucNumber.trim().toUpperCase(),
      insuranceProvider: form.insuranceProvider.trim(),
      insurancePolicyNumber: form.insurancePolicyNumber.trim().toUpperCase(),
      permitType: form.permitType.trim(),
      notes: form.notes.trim(),
      year: Number(form.year) || 2026,
      odometerKm: Math.max(0, Number(form.odometerKm) || 0),
      insurancePremium: Math.max(0, Number(form.insurancePremium) || 0),
    };

    if (editingId) {
      updateVehicle(editingId, payload);
    } else {
      addVehicle(payload);
    }
    setModalOpen(false);
    setFormError('');
  };

  const handleExportCSV = () => {
    const headers = [
      'Registration',
      'Make',
      'Model',
      'Year',
      'Fuel',
      'Color',
      'Odometer (km)',
      'Assigned To',
      'Status',
      'PUC Number',
      'PUC Issue Date',
      'PUC Expiry Date',
      'PUC Status',
      'Insurance Provider',
      'Policy Number',
      'Insurance Type',
      'Insurance Expiry Date',
      'Insurance Status',
      'Premium',
      'RC Expiry Date',
      'Road Tax Expiry Date',
      'Permit Type',
      'Last Service',
      'Next Service Due',
    ];
    const rows = filteredVehicles.map((v) => {
      const driver = state.employees.find((e) => e.id === v.assignedToId);
      return [
        v.registrationNumber,
        v.make,
        v.model,
        v.year,
        v.fuelType,
        v.color,
        v.odometerKm,
        driver?.name ?? 'Unassigned',
        v.status,
        v.pucNumber,
        v.pucIssueDate,
        v.pucExpiryDate,
        getComplianceStatus(v.pucExpiryDate, DEMO_TODAY),
        v.insuranceProvider,
        v.insurancePolicyNumber,
        v.insuranceType,
        v.insuranceExpiryDate,
        getComplianceStatus(v.insuranceExpiryDate, DEMO_TODAY),
        v.insurancePremium,
        v.rcExpiryDate,
        v.roadTaxExpiryDate,
        v.permitType,
        v.lastServiceDate,
        v.nextServiceDueDate,
      ];
    });
    const csv = buildCSV(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pine-hrms-vehicles-${DEMO_TODAY}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredVehicles.length} vehicle records to CSV.`);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setFuelFilter('All');
    setComplianceFilter('All');
  };

  const formTabs: { id: FormTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'info', label: 'Vehicle Info', icon: Car },
    { id: 'puc', label: 'PUC Details', icon: FileCheck2 },
    { id: 'insurance', label: 'Insurance', icon: ShieldCheck },
    { id: 'other', label: 'Other & Service', icon: Wrench },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Vehicles
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Company fleet registry, PUC certificates, insurance policies, RC, road tax, and service records
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#E54F38] text-slate-700 dark:text-slate-200 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" /> Add Vehicle
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Vehicles</span>
            <Car className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Fleet</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{stats.active}</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">In Maintenance</span>
            <Wrench className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">{stats.maintenance}</p>
        </div>
        <button
          type="button"
          onClick={() => setComplianceFilter((prev) => (prev === 'Attention' ? 'All' : 'Attention'))}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#E54F38]/60 p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">PUC Attention</span>
            <FileCheck2 className={`h-4 w-4 ${stats.pucAttention > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600'}`} />
          </div>
          <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${stats.pucAttention > 0 ? 'text-red-700 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
            {stats.pucAttention}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setComplianceFilter((prev) => (prev === 'Attention' ? 'All' : 'Attention'))}
          className="col-span-2 md:col-span-1 text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#E54F38]/60 p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Insurance Due</span>
            <ShieldAlert className={`h-4 w-4 ${stats.insuranceAttention > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600'}`} />
          </div>
          <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${stats.insuranceAttention > 0 ? 'text-red-700 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
            {stats.insuranceAttention}
          </p>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search vehicles"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search registration, make, model, PUC #, policy #, or driver..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E54F38]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by vehicle status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | Vehicle['status'])}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select
            aria-label="Filter by fuel type"
            value={fuelFilter}
            onChange={(e) => setFuelFilter(e.target.value as 'All' | Vehicle['fuelType'])}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="All">All Fuels</option>
            <option value="Petrol">Petrol</option>
            <option value="Diesel">Diesel</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Electric">Electric</option>
            <option value="CNG">CNG</option>
          </select>
          <select
            aria-label="Filter by compliance status"
            value={complianceFilter}
            onChange={(e) => setComplianceFilter(e.target.value as 'All' | 'Attention')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="All">All Compliance</option>
            <option value="Attention">Renewal / Expired Only</option>
          </select>
          {(search || statusFilter !== 'All' || fuelFilter !== 'All' || complianceFilter !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#E54F38] hover:underline px-2 py-1.5 cursor-pointer whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Fleet Table */}
      {filteredVehicles.length === 0 ? (
        <EmptyState
          title="No matching vehicles"
          description="Try clearing your filters or register a new company vehicle with PUC and insurance details."
          actionLabel={state.vehicles.length === 0 ? 'Add Vehicle' : 'Reset Filters'}
          onAction={state.vehicles.length === 0 ? openAddModal : resetFilters}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[1040px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Assigned Driver</th>
                <th className="px-4 py-3">Fuel / Odometer</th>
                <th className="px-4 py-3">PUC Certificate</th>
                <th className="px-4 py-3">Insurance Policy</th>
                <th className="px-4 py-3">RC / Tax / Service</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredVehicles.map((v) => {
                const driver = state.employees.find((e) => e.id === v.assignedToId);
                const pucStatus = getComplianceStatus(v.pucExpiryDate, DEMO_TODAY);
                const insStatus = getComplianceStatus(v.insuranceExpiryDate, DEMO_TODAY);

                return (
                  <tr key={v.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors align-top">
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs font-bold text-[#E54F38] tracking-wide">{v.registrationNumber}</p>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {v.make} {v.model}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {v.year}{v.color ? ` · ${v.color}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      {driver ? (
                        <div className="flex items-center gap-2.5">
                          <Avatar name={driver.name} avatarKey={driver.avatarKey} size="sm" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{driver.name}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{driver.department}</p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 dark:text-slate-400">Pool / Unassigned</span>
                      )}
                      {v.currentLocation && (
                        <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-[190px]" title={v.currentLocation}>
                          📍 {v.currentLocation}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{v.fuelType}</p>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {v.odometerKm.toLocaleString('en-US')} km
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{v.permitType || 'Standard'}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(v, 'puc')}
                        className="text-left group cursor-pointer"
                      >
                        <StatusText status={pucStatus} />
                        <p className="text-xs font-mono text-slate-700 dark:text-slate-200 tabular-nums mt-0.5 group-hover:text-[#E54F38]">
                          {v.pucExpiryDate || 'Not set'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {v.pucNumber || 'Add PUC #'} · {formatDaysDelta(v.pucExpiryDate)}
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(v, 'insurance')}
                        className="text-left group cursor-pointer"
                      >
                        <StatusText status={insStatus} />
                        <p className="text-xs font-mono text-slate-700 dark:text-slate-200 tabular-nums mt-0.5 whitespace-nowrap group-hover:text-[#E54F38]">
                          {v.insuranceExpiryDate || 'Not set'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {v.insuranceProvider || 'Add provider'} · {v.insurancePremium > 0 ? formatCurrency(v.insurancePremium, state.settings.currency) : '—'}
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-xs space-y-0.5 tabular-nums whitespace-nowrap">
                      <p className="text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400 dark:text-slate-500">RC:</span>{' '}
                        <span className="font-mono">{v.rcExpiryDate || '—'}</span>
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400 dark:text-slate-500">Tax:</span>{' '}
                        <span className="font-mono">{v.roadTaxExpiryDate || '—'}</span>
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400 dark:text-slate-500">Svc:</span>{' '}
                        <span className="font-mono">{v.nextServiceDueDate || '—'}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={v.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(v, 'info')}
                          aria-label={`Edit details for ${v.registrationNumber}`}
                          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#E54F38] hover:text-[#E54F38] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(v)}
                          aria-label={`Delete ${v.registrationNumber}`}
                          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Vehicle Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingId ? `Edit Vehicle · ${form.registrationNumber || 'Details'}` : 'Add Company Vehicle'}
        subtitle="Record registration, PUC certificate, insurance policy, RC, road tax, and service schedule"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3" role="tablist" aria-label="Vehicle detail sections">
            {formTabs.map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E54F38] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {formError && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          {/* Tab 1: Vehicle Info */}
          {activeTab === 'info' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="veh-reg" className={LABEL_CLS}>Registration Number *</label>
                <input
                  id="veh-reg"
                  type="text"
                  value={form.registrationNumber}
                  onChange={(e) => setField('registrationNumber', e.target.value)}
                  placeholder="TX-HR-9012"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
              </div>
              <div>
                <label htmlFor="veh-make" className={LABEL_CLS}>Make *</label>
                <input
                  id="veh-make"
                  type="text"
                  value={form.make}
                  onChange={(e) => setField('make', e.target.value)}
                  placeholder="Toyota"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="veh-model" className={LABEL_CLS}>Model *</label>
                <input
                  id="veh-model"
                  type="text"
                  value={form.model}
                  onChange={(e) => setField('model', e.target.value)}
                  placeholder="Corolla Hybrid"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="veh-year" className={LABEL_CLS}>Year</label>
                <input
                  id="veh-year"
                  type="number"
                  min={1990}
                  max={2030}
                  value={form.year}
                  onChange={(e) => setField('year', Number(e.target.value))}
                  className={`${INPUT_CLS} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="veh-fuel" className={LABEL_CLS}>Fuel Type</label>
                <select
                  id="veh-fuel"
                  value={form.fuelType}
                  onChange={(e) => setField('fuelType', e.target.value as Vehicle['fuelType'])}
                  className={INPUT_CLS}
                >
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Electric">Electric</option>
                  <option value="CNG">CNG</option>
                </select>
              </div>
              <div>
                <label htmlFor="veh-color" className={LABEL_CLS}>Color</label>
                <input
                  id="veh-color"
                  type="text"
                  value={form.color}
                  onChange={(e) => setField('color', e.target.value)}
                  placeholder="Pearl White"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="veh-chassis" className={LABEL_CLS}>Chassis / VIN Number</label>
                <input
                  id="veh-chassis"
                  type="text"
                  value={form.chassisNumber}
                  onChange={(e) => setField('chassisNumber', e.target.value)}
                  placeholder="4T1G11AK5RU104021"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
              </div>
              <div>
                <label htmlFor="veh-engine" className={LABEL_CLS}>Engine Number</label>
                <input
                  id="veh-engine"
                  type="text"
                  value={form.engineNumber}
                  onChange={(e) => setField('engineNumber', e.target.value)}
                  placeholder="A25A-FKS-88210"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
              </div>
              <div>
                <label htmlFor="veh-odo" className={LABEL_CLS}>Odometer (km)</label>
                <input
                  id="veh-odo"
                  type="number"
                  min={0}
                  value={form.odometerKm}
                  onChange={(e) => setField('odometerKm', Number(e.target.value))}
                  className={`${INPUT_CLS} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="veh-driver" className={LABEL_CLS}>Assigned Employee</label>
                <select
                  id="veh-driver"
                  value={form.assignedToId ?? ''}
                  onChange={(e) => setField('assignedToId', e.target.value || null)}
                  className={INPUT_CLS}
                >
                  <option value="">Pool / Unassigned</option>
                  {state.employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.department})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="veh-location" className={LABEL_CLS}>Current Location</label>
                <input
                  id="veh-location"
                  type="text"
                  value={form.currentLocation ?? ''}
                  onChange={(e) => {
                    setField('currentLocation', e.target.value);
                    setField('locationUpdatedAt', 'Just now');
                  }}
                  placeholder="e.g. Pune Hinjewadi Plant · Gate 2"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="veh-status" className={LABEL_CLS}>Status</label>
                <select
                  id="veh-status"
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value as Vehicle['status'])}
                  className={INPUT_CLS}
                >
                  <option value="Active">Active</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label htmlFor="veh-permit" className={LABEL_CLS}>Permit Type</label>
                <input
                  id="veh-permit"
                  type="text"
                  value={form.permitType}
                  onChange={(e) => setField('permitType', e.target.value)}
                  placeholder="Corporate Fleet"
                  className={INPUT_CLS}
                />
              </div>
            </div>
          )}

          {/* Tab 2: PUC Details */}
          {activeTab === 'puc' && (
            <div className="space-y-4">
              <CompliancePreview label="PUC" expiryDate={form.pucExpiryDate} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="veh-puc-no" className={LABEL_CLS}>PUC Certificate Number</label>
                  <input
                    id="veh-puc-no"
                    type="text"
                    value={form.pucNumber}
                    onChange={(e) => setField('pucNumber', e.target.value)}
                    placeholder="PUC-2026-88104"
                    className={`${INPUT_CLS} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label htmlFor="veh-puc-issue" className={LABEL_CLS}>PUC Issue Date</label>
                  <input
                    id="veh-puc-issue"
                    type="date"
                    value={form.pucIssueDate}
                    onChange={(e) => setField('pucIssueDate', e.target.value)}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="veh-puc-exp" className={LABEL_CLS}>PUC Expiry Date</label>
                  <input
                    id="veh-puc-exp"
                    type="date"
                    value={form.pucExpiryDate}
                    onChange={(e) => setField('pucExpiryDate', e.target.value)}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Vehicles within 30 days of PUC expiry are automatically flagged as <strong>Expiring Soon</strong> on the dashboard and fleet table.
              </p>
            </div>
          )}

          {/* Tab 3: Insurance Details */}
          {activeTab === 'insurance' && (
            <div className="space-y-4">
              <CompliancePreview label="Insurance" expiryDate={form.insuranceExpiryDate} />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="veh-ins-prov" className={LABEL_CLS}>Insurance Provider</label>
                  <input
                    id="veh-ins-prov"
                    type="text"
                    value={form.insuranceProvider}
                    onChange={(e) => setField('insuranceProvider', e.target.value)}
                    placeholder="Progressive Commercial"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label htmlFor="veh-ins-pol" className={LABEL_CLS}>Policy Number</label>
                  <input
                    id="veh-ins-pol"
                    type="text"
                    value={form.insurancePolicyNumber}
                    onChange={(e) => setField('insurancePolicyNumber', e.target.value)}
                    placeholder="POL-NW-994021"
                    className={`${INPUT_CLS} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label htmlFor="veh-ins-type" className={LABEL_CLS}>Coverage Type</label>
                  <select
                    id="veh-ins-type"
                    value={form.insuranceType}
                    onChange={(e) => setField('insuranceType', e.target.value as Vehicle['insuranceType'])}
                    className={INPUT_CLS}
                  >
                    <option value="Comprehensive">Comprehensive</option>
                    <option value="Third Party">Third Party</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="veh-ins-issue" className={LABEL_CLS}>Policy Start Date</label>
                  <input
                    id="veh-ins-issue"
                    type="date"
                    value={form.insuranceIssueDate}
                    onChange={(e) => setField('insuranceIssueDate', e.target.value)}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="veh-ins-exp" className={LABEL_CLS}>Policy Expiry Date</label>
                  <input
                    id="veh-ins-exp"
                    type="date"
                    value={form.insuranceExpiryDate}
                    onChange={(e) => setField('insuranceExpiryDate', e.target.value)}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="veh-ins-prem" className={LABEL_CLS}>Annual Premium ({state.settings.currency})</label>
                  <input
                    id="veh-ins-prem"
                    type="number"
                    min={0}
                    value={form.insurancePremium}
                    onChange={(e) => setField('insurancePremium', Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Other Compliance & Service */}
          {activeTab === 'other' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="veh-rc-exp" className={LABEL_CLS}>RC / Fitness Expiry Date</label>
                  <input
                    id="veh-rc-exp"
                    type="date"
                    value={form.rcExpiryDate}
                    onChange={(e) => setField('rcExpiryDate', e.target.value)}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="veh-tax-exp" className={LABEL_CLS}>Road Tax Expiry Date</label>
                  <input
                    id="veh-tax-exp"
                    type="date"
                    value={form.roadTaxExpiryDate}
                    onChange={(e) => setField('roadTaxExpiryDate', e.target.value)}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="veh-last-svc" className={LABEL_CLS}>Last Service Date</label>
                  <input
                    id="veh-last-svc"
                    type="date"
                    value={form.lastServiceDate}
                    onChange={(e) => setField('lastServiceDate', e.target.value)}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="veh-next-svc" className={LABEL_CLS}>Next Service Due Date</label>
                  <input
                    id="veh-next-svc"
                    type="date"
                    value={form.nextServiceDueDate}
                    onChange={(e) => setField('nextServiceDueDate', e.target.value)}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="veh-notes" className={LABEL_CLS}>Notes & Remarks</label>
                <textarea
                  id="veh-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setField('notes', e.target.value)}
                  placeholder="Workshop history, special permits, key location, driver remarks..."
                  className={INPUT_CLS}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Changes persist in browser localStorage
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#E54F38] hover:bg-[#CF422C] text-white text-xs font-semibold cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Register Vehicle'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        size="sm"
        title="Remove Vehicle"
        subtitle={deleteTarget ? `${deleteTarget.registrationNumber} · ${deleteTarget.make} ${deleteTarget.model}` : ''}
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Are you sure you want to remove this vehicle and its PUC, insurance, and service records from the fleet?
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (deleteTarget) deleteVehicle(deleteTarget.id);
              setDeleteTarget(null);
            }}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
          >
            Remove Vehicle
          </button>
        </div>
      </Modal>
    </div>
  );
}
