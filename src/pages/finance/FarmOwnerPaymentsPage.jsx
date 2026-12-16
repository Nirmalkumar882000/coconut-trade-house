import React, { useState } from 'react';
import { toast } from 'sonner';
import { Wallet, Printer, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { generateSequentialCode, formatCurrency, formatDate, todayDate } from '../../utils/generators';

export default function FarmOwnerPaymentsPage() {
  const { db, createItem, editItem } = useApp();
  const [payModal, setPayModal] = useState(null); // bill
  const [payForm, setPayForm] = useState({ amount: 0, mode: 'UPI', reference: '', date: todayDate(), notes: '' });
  const [confirmPay, setConfirmPay] = useState(false);
  const [receiptModal, setReceiptModal] = useState(null);

  const getFarmer = (id) => db.farmOwners.find((f) => f.id === id);

  const openPay = (bill) => {
    const balance = Math.max(0, Number(bill.netPayable) - Number(bill.amountPaid || 0));
    if (balance <= 0) {
      toast.info(`Bill ${bill.id} is already fully paid.`);
      return;
    }
    setPayForm({
      amount: balance,
      mode: 'UPI',
      reference: `UPI-${Date.now().toString().slice(-6)}`,
      date: todayDate(),
      notes: `Payment for ${bill.id}`,
    });
    setPayModal(bill);
  };

  const handleConfirmPayment = () => {
    const bill = payModal;
    const amt = Number(payForm.amount || 0);
    const balance = Math.max(0, Number(bill.netPayable) - Number(bill.amountPaid || 0));

    if (amt <= 0 || amt > balance) {
      toast.error(`Amount must be between ₹1 and ${formatCurrency(balance)}.`);
      return;
    }

    const newPaid = Number(bill.amountPaid || 0) + amt;
    const newStatus = newPaid >= Number(bill.netPayable) ? 'Farm Owner Paid' : 'Farm Owner Part Paid';

    const payId = generateSequentialCode('SPAY', db.supplierPayments);
    const paymentRecord = {
      id: payId,
      farmerId: bill.farmerId,
      billIds: [bill.id],
      date: payForm.date,
      amount: amt,
      mode: payForm.mode,
      reference: payForm.reference,
      notes: payForm.notes,
    };

    createItem(STORAGE_KEYS.SUPPLIER_PAYMENTS, paymentRecord);
    editItem(STORAGE_KEYS.PURCHASE_BILLS, bill.id, {
      amountPaid: newPaid,
      paymentStatus: newStatus,
    });

    toast.success(`Payment ${payId} recorded (${formatCurrency(amt)}).`);
    setPayModal(null);
    setReceiptModal(paymentRecord);
  };

  const columns = [
    { key: 'id', label: 'Bill No', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'date', label: 'Bill Date', render: (r) => formatDate(r.date) },
    { key: 'farmerId', label: 'Farm Owner', render: (r) => getFarmer(r.farmerId)?.name },
    { key: 'grossAmount', label: 'Gross', align: 'right', render: (r) => formatCurrency(r.grossAmount) },
    { key: 'totalDeductions', label: 'Deductions', align: 'right', render: (r) => formatCurrency(r.totalDeductions) },
    { key: 'netPayable', label: 'Net Payable', align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.netPayable)}</span> },
    { key: 'amountPaid', label: 'Paid', align: 'right', render: (r) => formatCurrency(r.amountPaid || 0) },
    {
      key: 'balance',
      label: 'Balance',
      align: 'right',
      sortable: false,
      render: (r) => {
        const bal = Math.max(0, Number(r.netPayable) - Number(r.amountPaid || 0));
        return <span className={bal > 0 ? 'font-bold text-amber-700' : 'text-emerald-700'}>{formatCurrency(bal)}</span>;
      },
    },
    { key: 'paymentStatus', label: 'Status', render: (r) => <StatusBadge status={r.paymentStatus} /> },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      align: 'right',
      render: (r) => {
        const bal = Math.max(0, Number(r.netPayable) - Number(r.amountPaid || 0));
        return bal > 0 ? (
          <button onClick={() => openPay(r)} className="inline-flex items-center gap-1 rounded-md bg-[#176B45] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#125537]">
            <Wallet className="h-3.5 w-3.5" /> Pay
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Settled
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Farm Owner Payments (F19)"
        description="Settle unpaid purchase bills via UPI, Bank Transfer, or Cash with duplicate-payment protection."
        breadcrumbs={[{ label: 'Finance & Accounts' }, { label: 'Farm Owner Payments' }]}
      />

      <DataTable
        columns={columns}
        data={db.purchaseBills}
        searchPlaceholder="Search bill no..."
        searchKeys={['id', 'paymentStatus']}
        filters={[
          { key: 'paymentStatus', label: 'Status', options: ['Farm Owner Payable', 'Farm Owner Part Paid', 'Farm Owner Paid'] },
        ]}
      />

      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={`Pay Farm Owner — ${payModal?.id}`} size="md">
        {payModal && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F5F8F5] p-3 text-xs space-y-1">
              <p className="font-semibold text-[#1E293B]">{getFarmer(payModal.farmerId)?.name} (UPI: {getFarmer(payModal.farmerId)?.upiId || 'N/A'})</p>
              <p className="text-[#64748B]">Net Payable: {formatCurrency(payModal.netPayable)} • Already Paid: {formatCurrency(payModal.amountPaid || 0)}</p>
              <p className="font-bold text-[#176B45]">Remaining Balance: {formatCurrency(payModal.netPayable - (payModal.amountPaid || 0))}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Payment Amount (₹)</label>
                <input type="number" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Payment Mode</label>
                <select value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option>UPI</option>
                  <option>Bank Transfer</option>
                  <option>Cash</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Payment Date</label>
                <input type="date" value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Reference / Ack</label>
                <input value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="button" onClick={() => setConfirmPay(true)} className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Approve & Record Payment</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmPay}
        onClose={() => setConfirmPay(false)}
        title="Confirm Farm Owner Payment"
        message={`Record ${payForm.mode} payment of ${formatCurrency(payForm.amount)} for ${payModal?.id}?`}
        confirmText="Confirm Payment"
        tone="primary"
        onConfirm={handleConfirmPayment}
      />

      <Modal
        open={!!receiptModal}
        onClose={() => setReceiptModal(null)}
        title={`Supplier Payment Receipt ${receiptModal?.id || ''}`}
        size="sm"
        footer={
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
            <Printer className="h-3.5 w-3.5" /> Print Receipt
          </button>
        }
      >
        {receiptModal && (
          <div className="space-y-2 text-xs">
            <p className="font-bold text-[#176B45]">{db.traderProfile?.businessName}</p>
            <p>Paid To: <span className="font-semibold">{getFarmer(receiptModal.farmerId)?.name}</span></p>
            <p>Date: {formatDate(receiptModal.date)}</p>
            <p>Bill(s): {receiptModal.billIds.join(', ')}</p>
            <p>Mode: {receiptModal.mode} ({receiptModal.reference})</p>
            <p className="pt-2 text-base font-bold text-[#176B45]">Amount Paid: {formatCurrency(receiptModal.amount)}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
