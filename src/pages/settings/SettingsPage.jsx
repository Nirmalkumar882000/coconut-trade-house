import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, Upload, RotateCcw, Save, Trash2, ShieldCheck, Eye } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import TraderProfilePage from '../masters/TraderProfilePage';
import { formatCurrency } from '../../utils/generators';
import { PERMISSION_OPTIONS, mapDesignationToRole } from '../../utils/roleAccess';

export default function SettingsPage({ initialTab = 'business' }) {
  const { db, updateSettings, updateTraderProfile, exportBackup, importBackup, resetDemoData, clearToEmptyWorkspace } = useApp();
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || initialTab;
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [chargeConfig, setChargeConfig] = useState(db.settings?.chargeConfig || {});
  const [reservationHours, setReservationHours] = useState(db.settings?.reservationExpiryHours || 24);
  const [grades, setGrades] = useState(db.settings?.coconutGrades || []);
  const [slabs, setSlabs] = useState(db.settings?.deliverySlabs || []);

  const handleSaveSettings = () => {
    updateSettings({
      chargeConfig,
      reservationExpiryHours: Number(reservationHours || 24),
      coconutGrades: grades,
      deliverySlabs: slabs,
    });
    toast.success('Settings saved to LocalStorage.');
  };

  const handleExport = () => {
    const dump = exportBackup();
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `velaan-bay-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('LocalStorage JSON backup downloaded.');
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        importBackup(parsed);
        toast.success('Backup restored successfully!');
      } catch (err) {
        toast.error(`Restore failed: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & Local Data Backup"
        description="Configure coconut grades, deduction rules, demo delivery slabs, user roles, and LocalStorage backup/restore."
        breadcrumbs={[{ label: 'Settings' }, { label: tab }]}
        actions={
          <button onClick={handleSaveSettings} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">
            <Save className="h-4 w-4" /> Save Settings
          </button>
        }
      />

      {tab === 'business' && (
        <div className="[&>div>div:first-child]:hidden">
          <TraderProfilePage />
        </div>
      )}

      {tab === 'charges' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-[#1E293B]">Procurement Charge & Deduction Rules (F18)</h3>
          <div className="divide-y divide-slate-100">
            {Object.entries(chargeConfig).map(([key, cfg]) => (
              <div key={key} className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs">
                <div>
                  <p className="font-semibold text-[#1E293B]">{cfg.label} <span className="text-[10px] text-amber-700">(Default Demo)</span></p>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(cfg.deductFromFarmOwner)}
                      onChange={(e) =>
                        setChargeConfig((prev) => ({
                          ...prev,
                          [key]: { ...prev[key], deductFromFarmOwner: e.target.checked },
                        }))
                      }
                    />
                    <span>Deduct from Farm Owner (unchecked = Trader Expense)</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
          <div className="pt-2">
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Stock Reservation Expiry (Hours)</label>
            <input type="number" value={reservationHours} onChange={(e) => setReservationHours(e.target.value)} className="w-32 rounded-lg border border-slate-200 px-3 py-1.5 text-sm" />
          </div>
        </div>
      )}

      {tab === 'grades' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-[#1E293B]">Configurable Coconut Grades (Default Demo Rates)</h3>
          {grades.map((g, idx) => (
            <div key={g.id} className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-center border-b border-slate-100 pb-3 text-xs">
              <span className="font-semibold">{g.name}</span>
              <span className="text-[#64748B]">{g.description}</span>
              <div>
                <label className="text-[10px] text-[#64748B]">Purchase ₹/KG</label>
                <input
                  type="number"
                  value={g.defaultPurchaseRatePerKg}
                  onChange={(e) => {
                    const next = [...grades];
                    next[idx] = { ...next[idx], defaultPurchaseRatePerKg: Number(e.target.value) };
                    setGrades(next);
                  }}
                  className="w-full rounded border border-slate-200 px-2 py-1"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#64748B]">Selling ₹/KG</label>
                <input
                  type="number"
                  value={g.defaultSellingRatePerKg}
                  onChange={(e) => {
                    const next = [...grades];
                    next[idx] = { ...next[idx], defaultSellingRatePerKg: Number(e.target.value) };
                    setGrades(next);
                  }}
                  className="w-full rounded border border-slate-200 px-2 py-1"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'slabs' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-[#1E293B]">Delivery Charge Slabs (F23 — Clearly Labelled Demo Slabs)</h3>
          <p className="text-xs text-[#64748B]">Replace these demo slabs with your business-approved transport rates.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[#64748B]">
                <tr><th className="p-2">Slab Name</th><th className="p-2">Weight (KG)</th><th className="p-2">Distance (KM)</th><th className="p-2 text-right">Base Charge</th><th className="p-2 text-right">Extra / KG</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slabs.map((s) => (
                  <tr key={s.id}>
                    <td className="p-2 font-medium">{s.name}</td>
                    <td className="p-2">{s.minWeightKg} – {s.maxWeightKg} kg</td>
                    <td className="p-2">{s.minDistanceKm} – {s.maxDistanceKm} km</td>
                    <td className="p-2 text-right font-semibold">{formatCurrency(s.baseCharge)}</td>
                    <td className="p-2 text-right">{formatCurrency(s.perExtraKg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#1E293B]">User Roles & Sidebar Permissions (F01)</h3>
                <p className="text-xs text-slate-500">
                  Toggle which modules each role can view in the left dual-rail sidebar. Changes apply immediately.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" /> Active: {db.traderProfile?.activeRole || 'Owner'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {(db.settings?.userRoles || []).map((r) => {
                const isOwnerRole = r.name === 'Owner' || (r.permissions || []).includes('all');
                const togglePerm = (permKey) => {
                  const current = r.permissions || [];
                  const nextPerms = current.includes(permKey)
                    ? current.filter((p) => p !== permKey)
                    : [...current, permKey];
                  const nextRoles = (db.settings?.userRoles || []).map((item) =>
                    item.id === r.id ? { ...item, permissions: nextPerms } : item
                  );
                  updateSettings({ userRoles: nextRoles });
                  toast.success(`Updated ${r.name} sidebar permissions.`);
                };

                return (
                  <div key={r.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-[#176B45]">{r.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {isOwnerRole ? 'Unrestricted access to all modules' : `${(r.permissions || []).length} permission(s) enabled`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateTraderProfile({ activeRole: r.name, activeEmployeeId: '' });
                          toast.success(`Switched sidebar to ${r.name} view`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview Sidebar
                      </button>
                    </div>

                    {isOwnerRole ? (
                      <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                        Owner role always has full access to all 9 ERP modules & configuration.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {PERMISSION_OPTIONS.filter((p) => p.key !== 'all').map((opt) => {
                          const checked = (r.permissions || []).includes(opt.key);
                          return (
                            <label
                              key={opt.key}
                              className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-[11px] transition ${
                                checked ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900 font-medium' : 'border-slate-100 bg-slate-50/40 text-slate-600'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePerm(opt.key)}
                                className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-500"
                              />
                              <span>{opt.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B]">Employee Access Directory</h3>
              <p className="text-xs text-slate-500">
                Each employee is mapped to a role based on their designation. Click Preview Access to test their exact sidebar view.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-2.5">Emp ID</th>
                    <th className="p-2.5">Employee Name</th>
                    <th className="p-2.5">Designation</th>
                    <th className="p-2.5">Mapped Role</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(db.employees || []).map((emp) => {
                    const mappedRole = mapDesignationToRole(emp.designation, db.settings?.userRoles);
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/70">
                        <td className="p-2.5 font-mono font-semibold text-emerald-700">{emp.id}</td>
                        <td className="p-2.5 font-semibold text-slate-800">{emp.name}</td>
                        <td className="p-2.5 text-slate-600">{emp.designation}</td>
                        <td className="p-2.5">
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                            {mappedRole}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-600">{emp.status}</td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              updateTraderProfile({ activeRole: mappedRole, activeEmployeeId: emp.id });
                              toast.success(`Viewing sidebar as ${emp.name} (${mappedRole})`);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <Eye className="h-3 w-3" /> Preview Access
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'backup' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-[#1E293B]">LocalStorage Data Backup, Restore & Reset</h3>
          <div className="flex flex-wrap gap-3">
            <button onClick={handleExport} className="inline-flex items-center gap-2 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
              <Download className="h-4 w-4" /> Export JSON Backup
            </button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#1E293B] hover:bg-slate-50">
              <Upload className="h-4 w-4" /> Import JSON Backup
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>
            <button onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100">
              <RotateCcw className="h-4 w-4" /> Load Sample Data
            </button>
            <button onClick={() => setConfirmClear(true)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100">
              <Trash2 className="h-4 w-4" /> Clear All Records (Empty Workspace)
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Load Sample Data"
        message="This will replace current records with the Tamil Nadu coconut trader sample dataset."
        confirmText="Load Sample Data"
        tone="amber"
        onConfirm={() => {
          resetDemoData();
          toast.success('Sample data loaded.');
        }}
      />

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear All Records"
        message="This will remove all transactional & master records from LocalStorage and leave an empty workspace."
        confirmText="Clear All"
        onConfirm={() => {
          clearToEmptyWorkspace();
          toast.success('Workspace cleared to empty state.');
        }}
      />
    </div>
  );
}
