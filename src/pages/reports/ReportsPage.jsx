import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import { computeProfitAndLoss } from '../../services/ledgerService';
import { calcAvailableStock } from '../../utils/calculations';
import { formatCurrency, formatNumber, todayDate } from '../../utils/generators';

export default function ReportsPage({ initialTab = 'pnl' }) {
  const { db } = useApp();
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || initialTab;
  const [rangePreset, setRangePreset] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const { startDate, endDate } = useMemo(() => {
    const today = todayDate();
    if (rangePreset === 'today') return { startDate: today, endDate: today };
    if (rangePreset === 'week') {
      const dt = new Date();
      dt.setDate(dt.getDate() - 7);
      return { startDate: dt.toISOString().split('T')[0], endDate: today };
    }
    if (rangePreset === 'month') {
      return { startDate: `${today.slice(0, 7)}-01`, endDate: today };
    }
    if (rangePreset === 'custom') return { startDate: customStart, endDate: customEnd };
    return { startDate: null, endDate: null };
  }, [rangePreset, customStart, customEnd]);

  const pnl = useMemo(
    () =>
      computeProfitAndLoss({
        salesInvoices: db.salesInvoices,
        purchaseBills: db.purchaseBills,
        expenses: db.expenses,
        salaryPayments: db.salaryPayments,
        startDate,
        endDate,
      }),
    [db, startDate, endDate]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Reports & Profit and Loss (F28)"
        description="Analyze harvest, procurement, inventory, sales, payments, and net profit."
        breadcrumbs={[{ label: 'Reports' }, { label: tab.toUpperCase() }]}
      />

      {tab === 'pnl' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-4">
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: 'week', label: 'This Week' },
              { id: 'month', label: 'This Month' },
              { id: 'custom', label: 'Custom Range' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setRangePreset(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${rangePreset === p.id ? 'bg-[#176B45] text-white' : 'bg-slate-100 text-[#1E293B]'}`}
              >
                {p.label}
              </button>
            ))}
            {rangePreset === 'custom' && (
              <div className="flex items-center gap-2 ml-2">
                <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="rounded border border-slate-200 px-2 py-1 text-xs" />
                <span className="text-xs">to</span>
                <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="rounded border border-slate-200 px-2 py-1 text-xs" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard title="Gross Sales" value={formatCurrency(pnl.grossSales)} subtitle={`${pnl.invoiceCount} invoice(s)`} />
            <StatCard title="Purchase Cost (Net Payable)" value={formatCurrency(pnl.purchaseCost)} subtitle={`${pnl.billCount} bill(s)`} tone="amber" />
            <StatCard title="Direct Charges (Trader)" value={formatCurrency(pnl.directCharges)} subtitle="Excludes farmer-deducted charges" tone="slate" />
            <StatCard title="Operating Expenses" value={formatCurrency(pnl.operatingExpenses)} tone="slate" />
            <StatCard title="Salary Paid" value={formatCurrency(pnl.salaryCost)} tone="slate" />
            <StatCard title="Net Profit" value={formatCurrency(pnl.netProfit)} tone={pnl.netProfit >= 0 ? 'green' : 'red'} />
          </div>
        </div>
      )}

      {tab === 'harvest' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Requests" value={formatNumber(db.harvestRequests.length)} />
          <StatCard title="Ripe Coconut Requests" value={formatNumber(db.harvestRequests.filter((r) => r.coconutType === 'Ripe Coconut').length)} />
          <StatCard title="Tender Coconut Requests" value={formatNumber(db.harvestRequests.filter((r) => r.coconutType === 'Tender Coconut').length)} />
        </div>
      )}

      {tab === 'procurement' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Purchase Bills" value={formatNumber(db.purchaseBills.length)} />
          <StatCard title="Gross Purchases" value={formatCurrency(db.purchaseBills.reduce((s, b) => s + Number(b.grossAmount || 0), 0))} />
          <StatCard title="Total Deductions" value={formatCurrency(db.purchaseBills.reduce((s, b) => s + Number(b.totalDeductions || 0), 0))} />
        </div>
      )}

      {tab === 'inventory' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {['Ripe Coconut', 'Tender Coconut', 'Kopparai', 'Husk'].map((cat) => (
            <StatCard
              key={cat}
              title={cat}
              value={formatNumber(db.inventory.filter((s) => s.item === cat).reduce((sum, s) => sum + calcAvailableStock(s), 0))}
              subtitle="Available units"
            />
          ))}
        </div>
      )}

      {tab === 'sales' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Orders" value={formatNumber(db.orders.length)} />
          <StatCard title="Total Invoices" value={formatNumber(db.salesInvoices.length)} />
          <StatCard title="Total Sales Value" value={formatCurrency(db.salesInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0))} />
        </div>
      )}

      {tab === 'payments' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Paid to Farm Owners" value={formatCurrency(db.supplierPayments.reduce((s, p) => s + Number(p.amount || 0), 0))} />
          <StatCard title="Total Collected from Buyers" value={formatCurrency(db.buyerPayments.reduce((s, p) => s + Number(p.amount || 0), 0))} />
        </div>
      )}
    </div>
  );
}
