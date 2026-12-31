import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Users, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatDate, formatNumber, formatCurrency, todayDate } from '../../utils/generators';

export default function HuskRemovalPage() {
  const { db, editItem } = useApp();
  const navigate = useNavigate();
  const [modal, setModal] = useState(null); // { type: 'assign'|'complete', req }
  const [form, setForm] = useState({});

  const cchList = db.workers.filter((w) => w.workerType === 'CCH' && w.status === 'Active');
  const ripeHarvests = db.harvestRequests.filter(
    (r) =>
      r.coconutType === 'Ripe Coconut' &&
      ['Plucked', 'Husk Removal Planned', 'Husk Removal Pending', 'Ready for Collection'].includes(r.status)
  );

  const getFarmerName = (id) => db.farmOwners.find((f) => f.id === id)?.name || id;
  const getCchName = (id) => db.workers.find((w) => w.id === id)?.name || '-';

  const openAssign = (req) => {
    const def = cchList[0];
    setForm({
      assignedCchId: req.assignedCchId || def?.id || '',
      huskRemovalDate: req.huskRemovalDate || todayDate(),
      labourCount: req.labourCount || 4,
      huskRemovalCharge: req.huskRemovalCharge || def?.perJobCharge || 2000,
    });
    setModal({ type: 'assign', req });
  };

  const openComplete = (req) => {
    const start = req.huskStartDate || req.huskRemovalDate || todayDate();
    const end = req.huskEndDate || todayDate();
    const charge = req.huskRemovalCharge || 2000;
    setForm({
      huskStartDate: start,
      huskEndDate: end,
      completedQty: req.harvestedQty || req.expectedQty || 0,
      labourCount: req.labourCount || 4,
      huskWorkerSalaryTotal: req.huskWorkerSalaryTotal || charge,
      huskRemovalCharge: charge,
      farmerConfirmed: req.farmerConfirmedHusk ? 'yes' : 'no',
      notes: '',
    });
    setModal({ type: 'complete', req });
  };

  const handleSave = (e) => {
    e.preventDefault();
    const { type, req } = modal;
    if (type === 'assign') {
      editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
        assignedCchId: form.assignedCchId,
        huskRemovalDate: form.huskRemovalDate,
        labourCount: Number(form.labourCount || 1),
        huskRemovalCharge: Number(form.huskRemovalCharge || 0),
        status: 'Husk Removal Planned',
      });
      toast.success(`Husk remover assigned for ${req.id}.`);
    } else {
      if (form.huskStartDate && form.huskEndDate && form.huskEndDate < form.huskStartDate) {
        return toast.error('Husk Removal End Date cannot be earlier than Start Date.');
      }
      const confirmed = form.farmerConfirmed === 'yes';
      editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
        huskStartDate: form.huskStartDate,
        huskEndDate: form.huskEndDate,
        harvestedQty: Number(form.completedQty || 0),
        labourCount: Number(form.labourCount || 1),
        huskWorkerSalaryTotal: Number(form.huskWorkerSalaryTotal || 0),
        huskRemovalCharge: Number(form.huskRemovalCharge || 0),
        farmerConfirmedHusk: confirmed,
        status: confirmed ? 'Ready for Collection' : 'Husk Removal Pending',
      });
      toast.success(
        confirmed
          ? `${req.id} confirmed! Moved to Ready for Collection (F13).`
          : `${req.id} marked Husk Removal Pending until farm owner confirms.`
      );
    }
    setModal(null);
  };

  const columns = [
    { key: 'id', label: 'Request ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'farmerId', label: 'Farm Owner', render: (r) => getFarmerName(r.farmerId) },
    { key: 'harvestedQty', label: 'Plucked Qty', align: 'right', render: (r) => `${formatNumber(r.harvestedQty || r.expectedQty)} nuts` },
    { key: 'assignedCchId', label: 'CCH Team', render: (r) => getCchName(r.assignedCchId) },
    {
      key: 'huskRemovalDate',
      label: 'Duration',
      render: (r) =>
        r.huskStartDate
          ? `${formatDate(r.huskStartDate)} – ${formatDate(r.huskEndDate)}`
          : formatDate(r.huskRemovalDate),
    },
    { key: 'labourCount', label: 'Workers', align: 'right', render: (r) => `${formatNumber(r.labourCount || 0)}` },
    { key: 'huskRemovalCharge', label: 'Total Salary / Charges', align: 'right', render: (r) => formatCurrency(r.huskWorkerSalaryTotal || r.huskRemovalCharge || 0) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          {r.status === 'Plucked' && (
            <button onClick={() => openAssign(r)} className="inline-flex items-center gap-1 rounded-md bg-[#176B45] px-2.5 py-1 text-xs font-medium text-white">
              <Users className="h-3.5 w-3.5" /> Assign CCH
            </button>
          )}
          {['Husk Removal Planned', 'Husk Removal Pending'].includes(r.status) && (
            <button onClick={() => openComplete(r)} className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white">
              <CheckCircle2 className="h-3.5 w-3.5" /> Record Completion
            </button>
          )}
          {r.status === 'Ready for Collection' && (
            <button onClick={() => navigate('/procurement?tab=ripe')} className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800">
              Collect & Bill <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Husk Removal Management (F11–F12)"
        description="Assign CCH labour teams for ripe coconuts and record farm owner completion confirmation."
        breadcrumbs={[{ label: 'Harvest Management' }, { label: 'Husk Removal' }]}
      />

      <DataTable columns={columns} data={ripeHarvests} searchPlaceholder="Search request ID..." searchKeys={['id', 'status']} />

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.type === 'assign' ? `F11: Assign CCH Team (${modal.req.id})` : `F12: Husk Removal Completion (${modal?.req?.id})`}
        size="md"
      >
        {modal && (
          <form onSubmit={handleSave} className="space-y-4">
            {modal.type === 'assign' ? (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Husk Remover Team (CCH)</label>
                  <select
                    value={form.assignedCchId}
                    onChange={(e) => {
                      const w = cchList.find((x) => x.id === e.target.value);
                      setForm({ ...form, assignedCchId: e.target.value, huskRemovalCharge: w?.perJobCharge || form.huskRemovalCharge });
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    {cchList.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.area})</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Assigned Date</label>
                    <input type="date" value={form.huskRemovalDate} onChange={(e) => setForm({ ...form, huskRemovalDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Labour Count</label>
                    <input type="number" value={form.labourCount} onChange={(e) => setForm({ ...form, labourCount: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Charges (₹)</label>
                  <input type="number" value={form.huskRemovalCharge} onChange={(e) => setForm({ ...form, huskRemovalCharge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Husk Removal Start Date *</label>
                    <input type="date" required value={form.huskStartDate} onChange={(e) => setForm({ ...form, huskStartDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Husk Removal End Date *</label>
                    <input type="date" required value={form.huskEndDate} onChange={(e) => setForm({ ...form, huskEndDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">No. of Workers Involved *</label>
                    <input type="number" min="1" required value={form.labourCount} onChange={(e) => setForm({ ...form, labourCount: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Total Worker Salary (₹) *</label>
                    <input type="number" min="0" required value={form.huskWorkerSalaryTotal} onChange={(e) => setForm({ ...form, huskWorkerSalaryTotal: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Completed Quantity (Nuts)</label>
                    <input type="number" value={form.completedQty} onChange={(e) => setForm({ ...form, completedQty: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Total Labour Charges (₹)</label>
                    <input type="number" value={form.huskRemovalCharge} onChange={(e) => setForm({ ...form, huskRemovalCharge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Farm Owner Confirmed Completion? (Decision F12-4)</label>
                  <select value={form.farmerConfirmed} onChange={(e) => setForm({ ...form, farmerConfirmed: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="yes">Yes — Move to Ready for Collection</option>
                    <option value="no">No — Keep Husk Removal Pending</option>
                  </select>
                </div>
              </>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Save</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
