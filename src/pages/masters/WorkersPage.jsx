import React, { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { generateSequentialCode, formatCurrency } from '../../utils/generators';

export default function WorkersPage({ workerType = 'CCP', embedded = false }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const isPlucker = workerType === 'CCP';
  const title = isPlucker ? 'Coconut Pluckers (CCP) (F03)' : 'Coconut Husk Removers (CCH) (F03)';
  const list = db.workers.filter((w) => w.workerType === workerType);

  const emptyForm = {
    name: '',
    mobile: '',
    address: '',
    area: '',
    workerType,
    engagementType: 'Service Provider',
    employeeId: '',
    dailySalary: 0,
    perJobCharge: isPlucker ? 1200 : 2000,
    availability: 'Available',
    status: 'Active',
  };
  const [form, setForm] = useState(emptyForm);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (w) => {
    setEditing(w);
    setForm({ ...emptyForm, ...w });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.mobile.trim()) return toast.error('Name and mobile are required.');
    const payload = {
      ...form,
      workerType,
      dailySalary: Number(form.dailySalary || 0),
      perJobCharge: Number(form.perJobCharge || 0),
    };
    if (editing) {
      editItem(STORAGE_KEYS.WORKERS, editing.id, payload);
      toast.success('Worker updated.');
    } else {
      const id = generateSequentialCode('WRK', db.workers);
      createItem(STORAGE_KEYS.WORKERS, { ...payload, id });
      toast.success(`Worker ${id} added.`);
    }
    setModalOpen(false);
  };

  const columns = [
    { key: 'id', label: 'Worker ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'name', label: 'Name', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-[#64748B]">{r.mobile}</p></div> },
    { key: 'area', label: 'Service Area' },
    { key: 'engagementType', label: 'Engagement' },
    { key: 'perJobCharge', label: 'Per Job Charge', align: 'right', render: (r) => formatCurrency(r.perJobCharge) },
    { key: 'availability', label: 'Availability', render: (r) => <StatusBadge status={r.availability} /> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          <button onClick={() => setViewing(r)} title="View Details" className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#176B45]"><Eye className="h-4 w-4" /></button>
          <button onClick={() => openEdit(r)} title="Edit" className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => setConfirmDelete(r)} title="Delete" className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          title={title}
          description="Manage availability, service areas, employee linkage, and per-job rates. Only active workers appear in planning lists."
          breadcrumbs={[{ label: 'Master Management' }, { label: isPlucker ? 'Pluckers (CCP)' : 'Husk Removers (CCH)' }]}
          actions={
            <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">
              <Plus className="h-4 w-4" /> Add {isPlucker ? 'Plucker' : 'Husk Remover'}
            </button>
          }
        />
      )}

      <DataTable
        columns={columns}
        data={list}
        searchPlaceholder="Search by name, mobile, area..."
        searchKeys={['id', 'name', 'mobile', 'area']}
        filters={[
          { key: 'availability', label: 'Availability', options: ['Available', 'Busy', 'On Leave'] },
          { key: 'status', label: 'Status', options: ['Active', 'Inactive'] },
        ]}
        emptyTitle={`No ${isPlucker ? 'pluckers (CCP)' : 'husk removers (CCH)'} registered yet`}
        emptyDescription="Add workers or teams with mobile number, area, and per-job charge."
        emptyAction={
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Add {isPlucker ? 'Plucker' : 'Husk Remover'}
          </button>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${workerType} (${editing.id})` : `Add ${workerType}`}>
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Name / Team Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Mobile *</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Service Area</label>
            <input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Engagement Type (Decision F03-4)</label>
            <select value={form.engagementType} onChange={(e) => setForm({ ...form, engagementType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Service Provider</option>
              <option>Employee</option>
            </select>
          </div>
          {form.engagementType === 'Employee' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Link Employee Record (F27)</label>
              <select value={form.employeeId || ''} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option value="">-- Select Employee --</option>
                {db.employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name} ({emp.id})</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Per Job Charge (₹)</label>
            <input type="number" value={form.perJobCharge} onChange={(e) => setForm({ ...form, perJobCharge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Availability</label>
            <select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Available</option>
              <option>Busy</option>
              <option>On Leave</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `${viewing.name} (${viewing.id})` : ''} size="sm">
        {viewing && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-[#64748B]">Type</span><p className="font-semibold">{viewing.workerType}</p></div>
            <div><span className="text-[#64748B]">Mobile</span><p className="font-semibold">{viewing.mobile}</p></div>
            <div><span className="text-[#64748B]">Area</span><p className="font-semibold">{viewing.area || '-'}</p></div>
            <div><span className="text-[#64748B]">Engagement</span><p className="font-semibold">{viewing.engagementType}</p></div>
            <div><span className="text-[#64748B]">Per Job Charge</span><p className="font-semibold">{formatCurrency(viewing.perJobCharge)}</p></div>
            <div><span className="text-[#64748B]">Availability / Status</span><p className="font-semibold">{viewing.availability} • {viewing.status}</p></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Worker"
        message={`Delete ${confirmDelete?.name}?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.WORKERS, confirmDelete.id);
          toast.success('Worker deleted.');
        }}
      />
    </div>
  );
}
