import React, { useState } from 'react';
import { toast } from 'sonner';
import { IndianRupee, Printer, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';
import { generateSequentialCode, formatCurrency, formatDate, todayDate } from '../../utils/generators';

export default function BuyerPaymentsPage() {
  const { db, createItem, editItem } = useApp();
  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({ amount: 0, mode: 'UPI', reference: '', date: todayDate(), notes: '' });
  const [receipt, setReceipt] = useState(null);

  const getBuyer = (id) => db.buyers.find((b) => b.id === id);

  const openCollect = (inv) => {
    const bal = Math.max(0, Number(inv.grandTotal) - Number(inv.amountPaid || 0));
    setPayForm({
      amount: bal,
      mode: 'UPI',
      reference: `UPI-${Date.now().toString().slice(-6)}`,
      date: todayDate(),
      notes: `Payment for ${inv.id}`,
    });
    setPayModal(inv);
  };

  const handleRecordPayment = (e) => {
    e.preventDefault();
    const inv = payModal;
    const amt = Number(payForm.amount || 0);
    const bal = Math.max(0, Number(inv.grandTotal) - Number(inv.amountPaid || 0));
    if (amt <= 0 || amt > bal) {
      toast.error(`Amount must be between ₹1 and ${formatCurrency(bal)} (overpayment prevented).`);
      return;
    }

    const newPaid = Number(inv.amountPaid || 0) + amt;
    const newStatus = newPaid >= Number(inv.grandTotal) ? 'Paid' : 'Part paid';
    const payId = generateSequentialCode('BPAY', db.buyerPayments);

    const rec = {
      id: payId,
      buyerId: inv.buyerId,
      invoiceIds: [inv.id],
      date: payForm.date,
      amount: amt,
      mode: payForm.mode,
      reference: payForm.reference,
      notes: payForm.notes,
    };

    createItem(STORAGE_KEYS.BUYER_PAYMENTS, rec);
    editItem(STORAGE_KEYS.SALES_INVOICES, inv.id, { amountPaid: newPaid, paymentStatus: newStatus });

    toast.success(`Buyer payment ${payId} recorded!`);
    setPayModal(null);
    setReceipt(rec);
  };

  const columns = [
    { key: 'id', label: 'Invoice No', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'date', label: 'Invoice Date', render: (r) => formatDate(r.date) },
    { key: 'buyerId', label: 'Buyer', render: (r) => getBuyer(r.buyerId)?.businessName },
    { key: 'grandTotal', label: 'Invoice Total', align: 'right', render: (r) => formatCurrency(r.grandTotal) },
    { key: 'amountPaid', label: 'Paid', align: 'right', render: (r) => formatCurrency(r.amountPaid || 0) },
    {
      key: 'balance',
      label: 'Balance Due',
      align: 'right',
      sortable: false,
      render: (r) => {
        const bal = Math.max(0, Number(r.grandTotal) - Number(r.amountPaid || 0));
        return <span className={bal > 0 ? 'font-bold text-red-600' : 'text-emerald-700'}>{formatCurrency(bal)}</span>;
      },
    },
    { key: 'paymentStatus', label: 'Status', render: (r) => <StatusBadge status={r.paymentStatus} /> },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      align: 'right',
      render: (r) => {
        const bal = Math.max(0, Number(r.grandTotal) - Number(r.amountPaid || 0));
        return bal > 0 ? (
          <button onClick={() => openCollect(r)} className="inline-flex items-center gap-1 rounded-md bg-[#176B45] px-2.5 py-1 text-xs font-medium text-white">
            <IndianRupee className="h-3.5 w-3.5" /> Receive
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Paid
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buyer Payments & Receipts (F26)"
        description="Collect full or partial payments against buyer invoices and update buyer ledgers immediately."
        breadcrumbs={[{ label: 'Finance & Accounts' }, { label: 'Buyer Payments' }]}
      />

      <DataTable
        columns={columns}
        data={db.salesInvoices}
        searchPlaceholder="Search invoice no, status..."
        searchKeys={['id', 'paymentStatus']}
        filters={[{ key: 'paymentStatus', label: 'Status', options: ['Buyer Outstanding', 'Part paid', 'Paid'] }]}
      />

      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={`Receive Buyer Payment — ${payModal?.id}`} size="md">
        {payModal && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="rounded-xl bg-[#F5F8F5] p-3 text-xs">
              <p className="font-semibold">{getBuyer(payModal.buyerId)?.businessName}</p>
              <p className="text-[#64748B]">Balance Due: <span className="font-bold text-red-600">{formatCurrency(payModal.grandTotal - (payModal.amountPaid || 0))}</span></p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Received Amount (₹)</label>
                <input type="number" step="0.5" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Payment Mode</label>
                <select value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option>UPI</option>
                  <option>Bank Transfer</option>
                  <option>Cash</option>
                  <option>Cheque</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Payment Date</label>
                <input type="date" value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Reference / Cheque No</label>
                <input required value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Record Payment</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={!!receipt}
        onClose={() => setReceipt(null)}
        title={`Buyer Payment Receipt ${receipt?.id || ''}`}
        size="sm"
        footer={
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
            <Printer className="h-3.5 w-3.5" /> Print Receipt
          </button>
        }
      >
        {receipt && (
          <div className="space-y-2 text-xs">
            <p className="font-bold text-[#176B45]">{db.traderProfile?.businessName}</p>
            <p>Received From: <span className="font-semibold">{getBuyer(receipt.buyerId)?.businessName}</span></p>
            <p>Date: {formatDate(receipt.date)}</p>
            <p>Invoice(s): {receipt.invoiceIds.join(', ')}</p>
            <p>Mode: {receipt.mode} ({receipt.reference})</p>
            <p className="pt-2 text-base font-bold text-[#176B45]">Amount Received: {formatCurrency(receipt.amount)}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
