import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/generators';

export default function BuyerPaymentsHistoryPage() {
  const { db } = useApp();
  const { activeBuyer } = useOutletContext();
  const myInvoices = activeBuyer ? db.salesInvoices.filter((i) => i.buyerId === activeBuyer.id) : [];
  const myPayments = activeBuyer ? db.buyerPayments.filter((p) => p.buyerId === activeBuyer.id) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Invoices & Payment History</h1>
        <p className="text-xs text-[#64748B]">Review your billed invoices, balances due, and payment receipts.</p>
      </div>

      <DataTable
        columns={[
          { key: 'id', label: 'Invoice No', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
          { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
          { key: 'dueDate', label: 'Due Date', render: (r) => formatDate(r.dueDate) },
          { key: 'grandTotal', label: 'Total', align: 'right', render: (r) => formatCurrency(r.grandTotal) },
          { key: 'amountPaid', label: 'Paid', align: 'right', render: (r) => formatCurrency(r.amountPaid || 0) },
          { key: 'paymentStatus', label: 'Status', render: (r) => <StatusBadge status={r.paymentStatus} /> },
        ]}
        data={myInvoices}
        searchPlaceholder="Search invoice no..."
        emptyTitle="No invoices yet"
        emptyDescription="Your billed invoices will appear here."
      />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-[#1E293B]">Payment Receipts ({myPayments.length})</h2>
        {myPayments.length === 0 ? (
          <p className="text-xs text-[#64748B]">No payments recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {myPayments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-[#1E293B]">{p.id} • {p.mode} ({p.reference})</p>
                  <p className="text-[#64748B]">{formatDate(p.date)} • Invoices: {p.invoiceIds.join(', ')}</p>
                </div>
                <span className="font-bold text-[#176B45]">{formatCurrency(p.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
