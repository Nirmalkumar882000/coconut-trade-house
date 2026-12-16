import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import { computeSupplierLedgers, computeBuyerLedgers, computeProfitAndLoss } from '../../services/ledgerService';
import { formatCurrency, formatDate } from '../../utils/generators';

export default function LedgersPage({ initialTab = 'supplier' }) {
  const { db } = useApp();
  const [tab, setTab] = useState(initialTab);

  const supplierLedgers = useMemo(
    () => computeSupplierLedgers(db.farmOwners, db.purchaseBills, db.supplierPayments),
    [db.farmOwners, db.purchaseBills, db.supplierPayments]
  );

  const buyerLedgers = useMemo(
    () => computeBuyerLedgers(db.buyers, db.salesInvoices, db.buyerPayments),
    [db.buyers, db.salesInvoices, db.buyerPayments]
  );

  const pnl = useMemo(
    () =>
      computeProfitAndLoss({
        salesInvoices: db.salesInvoices,
        purchaseBills: db.purchaseBills,
        expenses: db.expenses,
        salaryPayments: db.salaryPayments,
      }),
    [db.salesInvoices, db.purchaseBills, db.expenses, db.salaryPayments]
  );

  const allReceipts = useMemo(() => {
    const sup = db.supplierPayments.map((p) => ({
      id: p.id,
      date: p.date,
      partyType: 'Farm Owner (Payout)',
      partyName: db.farmOwners.find((f) => f.id === p.farmerId)?.name || p.farmerId,
      ref: p.billIds.join(', '),
      mode: p.mode,
      amount: p.amount,
    }));
    const buy = db.buyerPayments.map((p) => ({
      id: p.id,
      date: p.date,
      partyType: 'Buyer (Receipt)',
      partyName: db.buyers.find((b) => b.id === p.buyerId)?.businessName || p.buyerId,
      ref: p.invoiceIds.join(', '),
      mode: p.mode,
      amount: p.amount,
    }));
    return [...buy, ...sup].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [db]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Ledgers & Receipts (F28)"
        description="Supplier Ledger, Buyer Ledger, Trader Ledger, Payment Receipts, and Outstanding Dues."
        breadcrumbs={[{ label: 'Finance & Accounts' }, { label: 'Ledgers' }]}
      />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'supplier', label: 'Supplier Ledger' },
          { id: 'buyer', label: 'Buyer Ledger' },
          { id: 'trader', label: 'Trader Ledger' },
          { id: 'receipts', label: 'Payment Receipts' },
          { id: 'dues', label: 'Outstanding Dues' },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === t.id ? 'bg-[#176B45] text-white' : 'bg-white text-[#64748B]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'supplier' && (
        <DataTable
          columns={[
            { key: 'id', label: 'Farmer ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.farmer.id}</span> },
            { key: 'name', label: 'Farm Owner', render: (r) => r.farmer.name },
            { key: 'bills', label: 'Bills', align: 'right', render: (r) => r.bills.length },
            { key: 'totalGross', label: 'Total Purchases', align: 'right', render: (r) => formatCurrency(r.totalGross) },
            { key: 'totalDeductions', label: 'Deductions', align: 'right', render: (r) => formatCurrency(r.totalDeductions) },
            { key: 'totalPaid', label: 'Paid', align: 'right', render: (r) => formatCurrency(r.totalPaid) },
            { key: 'outstanding', label: 'Payable Balance', align: 'right', render: (r) => <span className={r.outstanding > 0 ? 'font-bold text-amber-700' : 'text-emerald-700'}>{formatCurrency(r.outstanding)}</span> },
          ]}
          data={supplierLedgers.map((l) => ({ ...l, id: l.farmer.id, name: l.farmer.name }))}
          searchPlaceholder="Search farm owner..."
          searchKeys={['id', 'name']}
        />
      )}

      {tab === 'buyer' && (
        <DataTable
          columns={[
            { key: 'id', label: 'Buyer ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.buyer.id}</span> },
            { key: 'name', label: 'Buyer', render: (r) => r.buyer.businessName },
            { key: 'totalInvoiced', label: 'Invoiced', align: 'right', render: (r) => formatCurrency(r.totalInvoiced) },
            { key: 'totalPaid', label: 'Received', align: 'right', render: (r) => formatCurrency(r.totalPaid) },
            { key: 'outstanding', label: 'Outstanding', align: 'right', render: (r) => <span className={r.outstanding > 0 ? 'font-bold text-red-600' : 'text-emerald-700'}>{formatCurrency(r.outstanding)}</span> },
            { key: 'creditLimit', label: 'Credit Limit', align: 'right', render: (r) => formatCurrency(r.buyer.creditLimit) },
            { key: 'status', label: 'Credit Status', render: (r) => <StatusBadge status={r.isOverdue ? 'Overdue' : r.isOverLimit ? 'Credit blocked' : 'Active'} /> },
          ]}
          data={buyerLedgers.map((l) => ({ ...l, id: l.buyer.id, name: l.buyer.businessName }))}
          searchPlaceholder="Search buyer..."
          searchKeys={['id', 'name']}
        />
      )}

      {tab === 'trader' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-[#1E293B]">Trader Summary Ledger (F28)</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <div className="rounded-lg bg-[#EAF5ED] p-4"><span className="text-xs text-[#64748B]">Gross Sales</span><p className="text-lg font-bold text-[#176B45]">{formatCurrency(pnl.grossSales)}</p></div>
            <div className="rounded-lg bg-slate-50 p-4"><span className="text-xs text-[#64748B]">Net Purchase Cost</span><p className="text-lg font-bold text-[#1E293B]">{formatCurrency(pnl.purchaseCost)}</p></div>
            <div className="rounded-lg bg-slate-50 p-4"><span className="text-xs text-[#64748B]">Direct Charges (Trader Borne)</span><p className="text-lg font-bold text-[#1E293B]">{formatCurrency(pnl.directCharges)}</p></div>
            <div className="rounded-lg bg-slate-50 p-4"><span className="text-xs text-[#64748B]">Operating Expenses</span><p className="text-lg font-bold text-[#1E293B]">{formatCurrency(pnl.operatingExpenses)}</p></div>
            <div className="rounded-lg bg-slate-50 p-4"><span className="text-xs text-[#64748B]">Employee Salaries Paid</span><p className="text-lg font-bold text-[#1E293B]">{formatCurrency(pnl.salaryCost)}</p></div>
            <div className={`rounded-lg p-4 ${pnl.netProfit >= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
              <span className="text-xs text-[#64748B]">Net Profit</span>
              <p className={`text-lg font-bold ${pnl.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{formatCurrency(pnl.netProfit)}</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'receipts' && (
        <DataTable
          columns={[
            { key: 'id', label: 'Receipt ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
            { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
            { key: 'partyType', label: 'Type' },
            { key: 'partyName', label: 'Party' },
            { key: 'ref', label: 'Bill / Invoice' },
            { key: 'mode', label: 'Mode' },
            { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.amount)}</span> },
          ]}
          data={allReceipts}
          searchPlaceholder="Search receipt, party..."
          searchKeys={['id', 'partyName', 'ref', 'mode']}
        />
      )}

      {tab === 'dues' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-semibold text-red-700">Buyer Receivables Due</h3>
            <div className="divide-y divide-slate-100 text-xs">
              {buyerLedgers.filter((l) => l.outstanding > 0).map((l) => (
                <div key={l.buyer.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-semibold">{l.buyer.businessName}</p>
                    <p className="text-[#64748B]">{l.isOverdue ? 'Has overdue invoices' : 'Within credit days'}</p>
                  </div>
                  <span className="font-bold text-red-600">{formatCurrency(l.outstanding)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-semibold text-amber-700">Farm Owner Payables Due</h3>
            <div className="divide-y divide-slate-100 text-xs">
              {supplierLedgers.filter((l) => l.outstanding > 0).map((l) => (
                <div key={l.farmer.id} className="flex items-center justify-between py-2.5">
                  <p className="font-semibold">{l.farmer.name} ({l.farmer.village})</p>
                  <span className="font-bold text-amber-700">{formatCurrency(l.outstanding)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
