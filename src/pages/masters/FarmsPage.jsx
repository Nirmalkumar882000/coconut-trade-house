import React, { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Eye, Pencil, Trash2, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { generateSequentialCode, formatNumber } from '../../utils/generators';
import { isValidDigiPin } from '../../utils/validators';
import { getMapSearchUrl } from '../../utils/mapLink';

const EMPTY_FARM = {
  farmName: '',
  ownerId: '',
  location: '',
  digiPin: '',
  acres: '',
  trees: '',
  coconutType: 'Ripe Coconut',
  expectedYield: '',
  address: '',
  notes: '',
};

export default function FarmsPage({ embedded = false }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState(EMPTY_FARM);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const getOwnerName = (id) => db.farmOwners.find((o) => o.id === id)?.name || id;

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FARM, ownerId: db.farmOwners[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (farm) => {
    setEditing(farm);
    setForm({ ...EMPTY_FARM, ...farm });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.farmName.trim()) return toast.error('Farm name is required.');
    if (!form.ownerId) return toast.error('Farm owner is required.');
    if (!isValidDigiPin(form.digiPin)) return toast.error('A valid DigiPin / geo location is required.');

    const payload = {
      ...form,
      acres: Number(form.acres || 0),
      trees: Number(form.trees || 0),
      expectedYield: Number(form.expectedYield || 0),
    };

    if (editing) {
      editItem(STORAGE_KEYS.FARMS, editing.id, payload);
      toast.success('Farm updated.');
    } else {
      const id = generateSequentialCode('FM', db.farms);
      createItem(STORAGE_KEYS.FARMS, { ...payload, id });
      toast.success(`Farm ${id} added.`);
    }
    setModalOpen(false);
  };

  const columns = [
    { key: 'id', label: 'Farm ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'farmName', label: 'Farm Name' },
    { key: 'ownerId', label: 'Farm Owner', render: (r) => getOwnerName(r.ownerId) },
    { key: 'location', label: 'Location' },
    {
      key: 'digiPin',
      label: 'DigiPin / Map',
      render: (r) => (
        <a href={getMapSearchUrl(r.location, r.digiPin)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-700 hover:underline">
          <MapPin className="h-3.5 w-3.5" /> {r.digiPin}
        </a>
      ),
    },
    { key: 'trees', label: 'Trees', align: 'right', render: (r) => formatNumber(r.trees) },
    { key: 'coconutType', label: 'Type' },
    { key: 'expectedYield', label: 'Expected Yield', align: 'right', render: (r) => `${formatNumber(r.expectedYield)} nuts` },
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
          title="Farms (F02)"
          description="Manage multiple farms per farm owner with DigiPin, tree counts, and expected yield."
          breadcrumbs={[{ label: 'Master Management' }, { label: 'Farms' }]}
          actions={
            <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">
              <Plus className="h-4 w-4" /> Add Farm
            </button>
          }
        />
      )}

      <DataTable
        columns={columns}
        data={db.farms}
        searchPlaceholder="Search farms by name, location, DigiPin..."
        searchKeys={['id', 'farmName', 'location', 'digiPin', 'coconutType']}
        filters={[
          { key: 'coconutType', label: 'Type', options: ['Ripe Coconut', 'Tender Coconut'] },
        ]}
        emptyTitle="No farms registered yet"
        emptyDescription="Add a coconut farm linked to a farm owner with DigiPin and tree count."
        emptyAction={
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Add Farm
          </button>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Farm (${editing.id})` : 'Add New Farm'}>
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Farm Name *</label>
            <input required value={form.farmName} onChange={(e) => setForm({ ...form, farmName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Farm Owner *</label>
            <select required value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              {db.farmOwners.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.village})</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Location *</label>
            <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">DigiPin *</label>
            <input required value={form.digiPin} onChange={(e) => setForm({ ...form, digiPin: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Total Acres</label>
            <input type="number" value={form.acres} onChange={(e) => setForm({ ...form, acres: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Number of Trees *</label>
            <input type="number" required value={form.trees} onChange={(e) => setForm({ ...form, trees: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Primary Coconut Type</label>
            <select value={form.coconutType} onChange={(e) => setForm({ ...form, coconutType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Ripe Coconut</option>
              <option>Tender Coconut</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Expected Yield (nuts)</label>
            <input type="number" value={form.expectedYield} onChange={(e) => setForm({ ...form, expectedYield: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Address & Notes</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Survey No / Street" className="mb-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">Save Farm</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `${viewing.farmName} (${viewing.id})` : ''} size="md">
        {viewing && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-[#64748B]">Farm Owner</span><p className="font-semibold">{getOwnerName(viewing.ownerId)}</p></div>
            <div><span className="text-[#64748B]">Location</span><p className="font-semibold">{viewing.location}</p></div>
            <div><span className="text-[#64748B]">DigiPin</span><p className="font-semibold">{viewing.digiPin}</p></div>
            <div><span className="text-[#64748B]">Coconut Type</span><p className="font-semibold">{viewing.coconutType}</p></div>
            <div><span className="text-[#64748B]">Acres / Trees</span><p className="font-semibold">{viewing.acres} acres • {formatNumber(viewing.trees)} trees</p></div>
            <div><span className="text-[#64748B]">Expected Yield</span><p className="font-semibold">{formatNumber(viewing.expectedYield)} nuts</p></div>
            <div className="col-span-2"><span className="text-[#64748B]">Address</span><p className="font-medium">{viewing.address || '-'}</p></div>
            <div className="col-span-2"><span className="text-[#64748B]">Notes</span><p className="font-medium">{viewing.notes || '-'}</p></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Farm"
        message={`Delete farm "${confirmDelete?.farmName}"?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.FARMS, confirmDelete.id);
          toast.success('Farm deleted.');
        }}
      />
    </div>
  );
}
