import React, { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { Plus, Eye, Pencil, Trash2, MapPin, MessageSquare, Phone } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { generateSequentialCode, formatCurrency, formatDate } from '../../utils/generators';
import { isValidMobile, isValidGST } from '../../utils/validators';
import { computeBuyerLedgers } from '../../services/ledgerService';
import { getMapSearchUrl } from '../../utils/mapLink';

const EMPTY_BUYER = {
  name: '',
  businessName: '',
  buyerType: 'Wholesale',
  mobile: '',
  email: '',
  address: '',
  digiPin: '',
  gstNumber: '',
  creditLimit: 0,
  creditDays: 0,
  openingBalance: 0,
  paymentTerms: 'Advance / COD',
  status: 'Active',
  distanceKm: 25,
};

export default function BuyersPage({ embedded = false }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_BUYER);
  const [viewing, setViewing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const buyerLedgers = useMemo(
    () => computeBuyerLedgers(db.buyers, db.salesInvoices, db.buyerPayments),
    [db.buyers, db.salesInvoices, db.buyerPayments]
  );

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_BUYER);
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({ ...EMPTY_BUYER, ...b });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.businessName.trim() || !form.name.trim()) return toast.error('Buyer and business name required.');
    if (!isValidMobile(form.mobile)) return toast.error('Valid 10-digit mobile required.');
    if (form.gstNumber && !isValidGST(form.gstNumber)) return toast.error('Invalid GSTIN format.');

    const payload = {
      ...form,
      creditLimit: Number(form.creditLimit || 0),
      creditDays: Number(form.creditDays || 0),
      openingBalance: Number(form.openingBalance || 0),
      distanceKm: Number(form.distanceKm || 0),
      paymentTerms: Number(form.creditLimit || 0) > 0 ? `${form.creditDays} Days Credit` : 'Advance / COD',
    };

    if (editing) {
      editItem(STORAGE_KEYS.BUYERS, editing.id, payload);
      toast.success('Buyer updated.');
    } else {
      const id = generateSequentialCode('BYR', db.buyers);
      createItem(STORAGE_KEYS.BUYERS, { ...payload, id });
      toast.success(`Buyer ${id} registered.`);
    }
    setModalOpen(false);
  };

  const handleLogNotice = (buyer, channel) => {
    const msg = `Hello ${buyer.name} (${buyer.businessName}), update from ${db.traderProfile?.businessName}.`;
    createItem(STORAGE_KEYS.MESSAGE_HISTORY, {
      id: generateSequentialCode('MSG', db.messageHistory),
      date: new Date().toISOString(),
      channel,
      recipientType: 'Buyer',
      recipientId: buyer.id,
      recipientName: buyer.businessName,
      content: msg,
      status: 'Logged (Local Demo)',
    });
    if (channel === 'WhatsApp' && buyer.mobile) {
      const clean = String(buyer.mobile).replace(/\D/g, '').slice(-10);
      window.open(`https://wa.me/91${clean}?text=${encodeURIComponent(msg)}`, '_blank', 'noreferrer');
    }
    toast.success(`${channel} message logged to Message History.`);
  };

  const columns = [
    { key: 'id', label: 'Buyer ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    {
      key: 'businessName',
      label: 'Business / Contact',
      render: (r) => (
        <div>
          <p className="font-medium text-[#1E293B]">{r.businessName}</p>
          <p className="text-xs text-[#64748B]">{r.name} • {r.mobile}</p>
        </div>
      ),
    },
    { key: 'buyerType', label: 'Type' },
    { key: 'creditLimit', label: 'Credit Limit', align: 'right', render: (r) => (r.creditLimit > 0 ? formatCurrency(r.creditLimit) : 'COD / Advance') },
    {
      key: 'outstanding',
      label: 'Outstanding',
      align: 'right',
      sortable: false,
      render: (r) => {
        const l = buyerLedgers.find((x) => x.buyer.id === r.id);
        return <span className={l?.creditBlocked ? 'font-semibold text-red-600' : 'font-medium'}>{formatCurrency(l?.outstanding || 0)}</span>;
      },
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          <button onClick={() => setViewing(r)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#176B45]"><Eye className="h-4 w-4" /></button>
          <button onClick={() => openEdit(r)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => setConfirmDelete(r)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  const viewedLedger = viewing ? buyerLedgers.find((l) => l.buyer.id === viewing.id) : null;

  return (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          title="Buyers (F04)"
          description="Manage market, factory, and wholesale buyers, credit limits, and Buyer Portal access."
          breadcrumbs={[{ label: 'Master Management' }, { label: 'Buyers' }]}
          actions={
            <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">
              <Plus className="h-4 w-4" /> Add Buyer
            </button>
          }
        />
      )}

      <DataTable
        columns={columns}
        data={db.buyers}
        searchPlaceholder="Search buyers by name, business, mobile..."
        searchKeys={['id', 'name', 'businessName', 'mobile', 'buyerType']}
        filters={[{ key: 'buyerType', label: 'Type', options: ['Market', 'Factory', 'Wholesale'] }]}
        emptyTitle="No buyers registered yet"
        emptyDescription="Add a market, factory, or wholesale buyer with credit limit and delivery distance."
        emptyAction={
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Add Buyer
          </button>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Buyer (${editing.id})` : 'Register Buyer'}>
        <form onSubmit={handleSave} autoComplete="off" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Business Name *</label>
            <input name="buyer_business_name" autoComplete="off" required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Contact Name *</label>
            <input name="buyer_contact_person" autoComplete="off" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Buyer Type</label>
            <select name="buyer_type" value={form.buyerType} onChange={(e) => setForm({ ...form, buyerType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Market</option>
              <option>Factory</option>
              <option>Wholesale</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Mobile *</label>
            <input name="buyer_mobile" autoComplete="off" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Email</label>
            <input name="buyer_email" autoComplete="off" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">DigiPin</label>
            <input name="buyer_digipin" autoComplete="off" value={form.digiPin} onChange={(e) => setForm({ ...form, digiPin: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Address</label>
            <input name="buyer_address" autoComplete="off" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">GST Number</label>
            <input name="buyer_gstin" autoComplete="off" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Distance from Trader (KM)</label>
            <input type="number" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Credit Limit (₹, 0 = COD/Advance only)</label>
            <input type="number" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Credit Days</label>
            <input type="number" value={form.creditDays} onChange={(e) => setForm({ ...form, creditDays: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]">Save Buyer</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.businessName} subtitle={viewing ? `${viewing.id} • ${viewing.buyerType} • ${viewing.paymentTerms}` : ''} size="xl">
        {viewing && viewedLedger && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F8F5] p-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 flex-1 text-xs">
                <div><span className="text-[#64748B]">Total Invoiced</span><p className="text-sm font-bold">{formatCurrency(viewedLedger.totalInvoiced)}</p></div>
                <div><span className="text-[#64748B]">Total Paid</span><p className="text-sm font-bold text-[#176B45]">{formatCurrency(viewedLedger.totalPaid)}</p></div>
                <div><span className="text-[#64748B]">Outstanding</span><p className="text-sm font-bold text-red-600">{formatCurrency(viewedLedger.outstanding)}</p></div>
                <div>
                  <span className="text-[#64748B]">DIGIPIN / Map</span>
                  <p className="text-xs font-mono font-bold text-emerald-700">
                    <a href={getMapSearchUrl(viewing.address, viewing.digiPin)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                      <MapPin className="h-3.5 w-3.5" /> {viewing.digiPin || 'Open Map'}
                    </a>
                  </p>
                </div>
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

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[#64748B]">
                  <tr><th className="p-2.5">Invoice</th><th className="p-2.5">Date</th><th className="p-2.5">Due Date</th><th className="p-2.5 text-right">Amount</th><th className="p-2.5">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewedLedger.invoices.map((i) => (
                    <tr key={i.id}><td className="p-2.5 font-medium">{i.id}</td><td className="p-2.5">{formatDate(i.date)}</td><td className="p-2.5">{formatDate(i.dueDate)}</td><td className="p-2.5 text-right font-semibold">{formatCurrency(i.grandTotal)}</td><td className="p-2.5"><StatusBadge status={i.paymentStatus} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Buyer"
        message={`Delete buyer "${confirmDelete?.businessName}"?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.BUYERS, confirmDelete.id);
          toast.success('Buyer deleted.');
        }}
      />
    </div>
  );
}
