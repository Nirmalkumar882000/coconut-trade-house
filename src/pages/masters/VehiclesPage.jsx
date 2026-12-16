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
import { generateSequentialCode, formatCurrency, formatNumber } from '../../utils/generators';

const EMPTY_VEH = {
  vehicleNumber: '',
  vehicleType: 'Eicher 14ft Truck',
  driverName: '',
  driverMobile: '',
  capacityKg: 3500,
  ownershipType: 'Own',
  perTripCharge: 1200,
  availability: 'Available',
  status: 'Active',
};

export default function VehiclesPage({ embedded = false }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState(EMPTY_VEH);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_VEH);
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({ ...EMPTY_VEH, ...v });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.vehicleNumber.trim() || !form.driverName.trim()) return toast.error('Vehicle number and driver required.');
    const payload = {
      ...form,
      vehicleNumber: form.vehicleNumber.toUpperCase(),
      capacityKg: Number(form.capacityKg || 0),
      perTripCharge: Number(form.perTripCharge || 0),
    };
    if (editing) {
      editItem(STORAGE_KEYS.VEHICLES, editing.id, payload);
      toast.success('Vehicle updated.');
    } else {
      const id = generateSequentialCode('VEH', db.vehicles);
      createItem(STORAGE_KEYS.VEHICLES, { ...payload, id });
      toast.success(`Vehicle ${id} added.`);
    }
    setModalOpen(false);
  };

  const columns = [
    { key: 'id', label: 'ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'vehicleNumber', label: 'Vehicle Number', render: (r) => <div><p className="font-semibold">{r.vehicleNumber}</p><p className="text-xs text-[#64748B]">{r.vehicleType}</p></div> },
    { key: 'driverName', label: 'Driver', render: (r) => <div><p className="font-medium">{r.driverName}</p><p className="text-xs text-[#64748B]">{r.driverMobile}</p></div> },
    { key: 'ownershipType', label: 'Ownership' },
    { key: 'capacityKg', label: 'Capacity', align: 'right', render: (r) => `${formatNumber(r.capacityKg)} KG` },
    { key: 'perTripCharge', label: 'Per Trip', align: 'right', render: (r) => formatCurrency(r.perTripCharge) },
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
          title="Vehicles & Drivers (F03)"
          description="Manage own and hired transport vehicles for farm collection and buyer delivery."
          breadcrumbs={[{ label: 'Master Management' }, { label: 'Vehicles & Drivers' }]}
          actions={
            <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">
              <Plus className="h-4 w-4" /> Add Vehicle
            </button>
          }
        />
      )}

      <DataTable
        columns={columns}
        data={db.vehicles}
        searchPlaceholder="Search vehicle number, driver..."
        searchKeys={['id', 'vehicleNumber', 'vehicleType', 'driverName']}
        filters={[{ key: 'ownershipType', label: 'Ownership', options: ['Own', 'Hired'] }]}
        emptyTitle="No vehicles registered yet"
        emptyDescription="Add own or hired transport vehicles and driver contacts."
        emptyAction={
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Add Vehicle
          </button>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Vehicle (${editing.id})` : 'Add Vehicle'}>
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Vehicle Number *</label>
            <input required value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} placeholder="TN-41-AB-1234" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Vehicle Type</label>
            <input value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Driver Name *</label>
            <input required value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Driver Mobile</label>
            <input value={form.driverMobile} onChange={(e) => setForm({ ...form, driverMobile: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Capacity (KG)</label>
            <input type="number" value={form.capacityKg} onChange={(e) => setForm({ ...form, capacityKg: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Ownership</label>
            <select value={form.ownershipType} onChange={(e) => setForm({ ...form, ownershipType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Own</option>
              <option>Hired</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Per Trip Charge (₹)</label>
            <input type="number" value={form.perTripCharge} onChange={(e) => setForm({ ...form, perTripCharge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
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
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">Save Vehicle</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `${viewing.vehicleNumber} (${viewing.id})` : ''} size="sm">
        {viewing && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-[#64748B]">Vehicle Type</span><p className="font-semibold">{viewing.vehicleType}</p></div>
            <div><span className="text-[#64748B]">Ownership</span><p className="font-semibold">{viewing.ownershipType}</p></div>
            <div><span className="text-[#64748B]">Driver</span><p className="font-semibold">{viewing.driverName}</p></div>
            <div><span className="text-[#64748B]">Driver Mobile</span><p className="font-semibold">{viewing.driverMobile || '-'}</p></div>
            <div><span className="text-[#64748B]">Capacity</span><p className="font-semibold">{formatNumber(viewing.capacityKg)} KG</p></div>
            <div><span className="text-[#64748B]">Per Trip Charge</span><p className="font-semibold">{formatCurrency(viewing.perTripCharge)}</p></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Vehicle"
        message={`Delete vehicle ${confirmDelete?.vehicleNumber}?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.VEHICLES, confirmDelete.id);
          toast.success('Vehicle deleted.');
        }}
      />
    </div>
  );
}
