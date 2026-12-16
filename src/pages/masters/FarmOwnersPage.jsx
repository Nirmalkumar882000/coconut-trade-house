import React, { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { Plus, Eye, Pencil, Trash2, MessageSquare, Phone } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { generateSequentialCode, formatCurrency, formatDate } from '../../utils/generators';
import { isValidMobile, isValidDigiPin } from '../../utils/validators';
import { computeSupplierLedgers } from '../../services/ledgerService';

const EMPTY_FARMER = {
  name: '',
  mobile: '',
  altMobile: '',
  address: '',
  village: '',
  district: 'Coimbatore',
  state: 'Tamil Nadu',
  digiPin: '',
  landmark: '',
  bankName: '',
  accountNumber: '',
  ifsc: '',
  upiId: '',
  appRegistered: true,
  notes: '',
};

export default function FarmOwnersPage({ embedded = false }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FARMER);
  const [viewing, setViewing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const supplierLedgers = useMemo(
    () => computeSupplierLedgers(db.farmOwners, db.purchaseBills, db.supplierPayments),
    [db.farmOwners, db.purchaseBills, db.supplierPayments]
  );

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FARMER);
    setModalOpen(true);
  };

  const openEdit = (farmer) => {
    setEditing(farmer);
    setForm({ ...EMPTY_FARMER, ...farmer });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Farmer name is required.');
    if (!isValidMobile(form.mobile)) return toast.error('Valid 10-digit mobile number is required.');
    if (!isValidDigiPin(form.digiPin)) return toast.error('Valid DigiPin is required.');

    // One mobile = one farm owner rule (F02 acceptance check)
    const dup = db.farmOwners.find(
      (f) => f.mobile === form.mobile.trim() && (!editing || f.id !== editing.id)
    );
    if (dup) return toast.error(`Mobile ${form.mobile} is already registered to ${dup.name}.`);

    if (editing) {
      editItem(STORAGE_KEYS.FARM_OWNERS, editing.id, form);
      toast.success('Farm owner updated.');
    } else {
      const id = generateSequentialCode('FRM', db.farmOwners);
      createItem(STORAGE_KEYS.FARM_OWNERS, { ...form, id });
      toast.success(`Farm owner ${id} registered.`);
    }
    setModalOpen(false);
  };

  const handleLogNotice = (farmer, channel) => {
    const id = generateSequentialCode('MSG', db.messageHistory);
    createItem(STORAGE_KEYS.MESSAGE_HISTORY, {
      id,
      date: new Date().toISOString(),
      channel,
      recipientType: 'Farm Owner',
      recipientId: farmer.id,
      recipientName: farmer.name,
      content: `Hello ${farmer.name}, this is a Velaan Bay update from ${db.traderProfile?.businessName}.`,
      status: 'Prepared / Logged',
    });
    toast.success(`${channel} notice logged for ${farmer.name} (local simulation).`);
  };

  const columns = [
    { key: 'id', label: 'Farmer ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    {
      key: 'name',
      label: 'Farm Owner',
      render: (r) => (
        <div>
          <p className="font-medium text-[#1E293B]">{r.name}</p>
          <p className="text-xs text-[#64748B]">{r.mobile}</p>
        </div>
      ),
    },
    { key: 'village', label: 'Village / District', render: (r) => `${r.village}, ${r.district}` },
    { key: 'digiPin', label: 'DigiPin' },
    {
      key: 'appRegistered',
      label: 'Channel',
      render: (r) => (
        <StatusBadge status={r.appRegistered ? 'Active' : 'Phone Only'} />
      ),
    },
    {
      key: 'farmsCount',
      label: 'Farms',
      sortable: false,
      render: (r) => db.farms.filter((f) => f.ownerId === r.id).length,
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          <button onClick={() => setViewing(r)} title="View Profile" className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#176B45]">
            <Eye className="h-4 w-4" />
          </button>
          <button onClick={() => openEdit(r)} title="Edit" className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => setConfirmDelete(r)} title="Delete" className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const viewedLedger = viewing ? supplierLedgers.find((l) => l.farmer.id === viewing.id) : null;
  const viewedFarms = viewing ? db.farms.filter((f) => f.ownerId === viewing.id) : [];
  const viewedRequests = viewing ? db.harvestRequests.filter((r) => r.farmerId === viewing.id) : [];

  return (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          title="Farm Owners (F02)"
          description="Register coconut farm owners, bank/UPI details, DigiPin, and Velaan Bay App status."
          breadcrumbs={[{ label: 'Master Management' }, { label: 'Farm Owners' }]}
          actions={
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]"
            >
              <Plus className="h-4 w-4" /> Add Farm Owner
            </button>
          }
        />
      )}

      <DataTable
        columns={columns}
        data={db.farmOwners}
        searchPlaceholder="Search by name, mobile, village, ID..."
        searchKeys={['id', 'name', 'mobile', 'village', 'district', 'digiPin']}
        filters={[
          {
            key: 'district',
            label: 'District',
            options: [...new Set(db.farmOwners.map((f) => f.district))],
          },
          {
            key: 'appRegistered',
            label: 'App Status',
            options: [
              { label: 'App Registered', value: 'true' },
              { label: 'Phone Only', value: 'false' },
            ],
            match: (r, val) => String(r.appRegistered) === val,
          },
        ]}
        emptyTitle="No farm owners registered yet"
        emptyDescription="Add your first coconut farm owner with mobile number, village, DigiPin, and bank/UPI details."
        emptyAction={
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Add Farm Owner
          </button>
        }
      />

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Farm Owner (${editing.id})` : 'Register New Farm Owner'}
        size="lg"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Full Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Mobile (Unique) *</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Alternate Mobile</label>
            <input value={form.altMobile} onChange={(e) => setForm({ ...form, altMobile: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">DigiPin *</label>
            <input required value={form.digiPin} onChange={(e) => setForm({ ...form, digiPin: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Village *</label>
            <input required value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">District *</label>
            <input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Address & Landmark</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" className="mb-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input value={form.landmark} onChange={(e) => setForm({ ...form, landmark: e.target.value })} placeholder="Landmark" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Bank Name</label>
            <input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Account Number</label>
            <input value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">IFSC Code</label>
            <input value={form.ifsc} onChange={(e) => setForm({ ...form, ifsc: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">UPI ID</label>
            <input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <input id="appReg" type="checkbox" checked={form.appRegistered} onChange={(e) => setForm({ ...form, appRegistered: e.target.checked })} className="h-4 w-4 rounded text-[#176B45]" />
            <label htmlFor="appReg" className="text-sm text-[#1E293B]">Registered on Velaan Bay Mobile App (uncheck for Phone-only)</label>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">Save Farm Owner</button>
          </div>
        </form>
      </Modal>

      {/* Farmer 360 Profile Modal */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.name} (${viewing.id})` : ''}
        subtitle={viewing ? `${viewing.village}, ${viewing.district} • DigiPin: ${viewing.digiPin}` : ''}
        size="xl"
      >
        {viewing && viewedLedger && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F8F5] p-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 flex-1 text-xs">
                <div><span className="text-[#64748B]">Total Gross</span><p className="font-bold text-sm">{formatCurrency(viewedLedger.totalGross)}</p></div>
                <div><span className="text-[#64748B]">Deductions</span><p className="font-bold text-sm">{formatCurrency(viewedLedger.totalDeductions)}</p></div>
                <div><span className="text-[#64748B]">Paid</span><p className="font-bold text-sm text-[#176B45]">{formatCurrency(viewedLedger.totalPaid)}</p></div>
                <div><span className="text-[#64748B]">Payable Balance</span><p className="font-bold text-sm text-amber-700">{formatCurrency(viewedLedger.outstanding)}</p></div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleLogNotice(viewing, 'WhatsApp')} className="inline-flex items-center gap-1 rounded-lg bg-[#176B45] px-3 py-1.5 text-xs font-medium text-white">
                  <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                </button>
                <button onClick={() => handleLogNotice(viewing, 'SMS')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#1E293B]">
                  <Phone className="h-3.5 w-3.5" /> SMS
                </button>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase text-[#64748B]">Associated Farms ({viewedFarms.length})</h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {viewedFarms.map((fm) => (
                  <div key={fm.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                    <p className="font-semibold text-[#1E293B]">{fm.farmName} ({fm.id})</p>
                    <p className="text-[#64748B]">{fm.acres} acres • {fm.trees} trees • {fm.coconutType}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase text-[#64748B]">Purchase Bills & Payment History</h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[#64748B]">
                    <tr><th className="p-2.5">Bill ID</th><th className="p-2.5">Date</th><th className="p-2.5">Type</th><th className="p-2.5 text-right">Net Payable</th><th className="p-2.5">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewedLedger.bills.map((b) => (
                      <tr key={b.id}><td className="p-2.5 font-medium">{b.id}</td><td className="p-2.5">{formatDate(b.date)}</td><td className="p-2.5">{b.coconutType}</td><td className="p-2.5 text-right font-semibold">{formatCurrency(b.netPayable)}</td><td className="p-2.5"><StatusBadge status={b.paymentStatus} /></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase text-[#64748B]">Harvest Request History ({viewedRequests.length})</h4>
              <div className="space-y-1.5">
                {viewedRequests.map((req) => (
                  <div key={req.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs">
                    <span>{req.id} • {formatDate(req.requestDate)} • {req.expectedQty} nuts</span>
                    <StatusBadge status={req.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Farm Owner"
        message={`Are you sure you want to delete ${confirmDelete?.name}? This will not remove historical bills.`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.FARM_OWNERS, confirmDelete.id);
          toast.success('Farm owner deleted.');
        }}
      />
    </div>
  );
}
