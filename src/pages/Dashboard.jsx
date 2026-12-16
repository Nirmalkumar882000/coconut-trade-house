import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  ShoppingBag,
  Sprout,
  Clock,
  Boxes,
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  Truck,
  ArrowRight,
  Wallet,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import { calcAvailableStock } from '../utils/calculations';
import { computeBuyerLedgers, computeSupplierLedgers, computeProfitAndLoss } from '../services/ledgerService';
import { formatCurrency, formatNumber, formatDate, todayDate } from '../utils/generators';

const CHART_COLORS = ['#176B45', '#2FA66A', '#F59E0B', '#0EA5E9', '#8B5CF6', '#EF4444'];

export default function Dashboard() {
  const { db, t } = useApp();
  const navigate = useNavigate();
  const today = todayDate();
  const currentMonth = today.slice(0, 7);

  const metrics = useMemo(() => {
    const totalFarmOwners = db.farmOwners.length;
    const totalBuyers = db.buyers.length;

    const todaysRequests = db.harvestRequests.filter((r) => r.requestDate === today).length;
    const pendingRequests = db.harvestRequests.filter(
      (r) => !['Billed', 'Declined'].includes(r.status)
    ).length;
    const todaysHarvestQty = db.harvestRequests
      .filter((r) => r.actualHarvestDate === today || r.plannedDate === today)
      .reduce((s, r) => s + Number(r.harvestedQty || r.expectedQty || 0), 0);

    const ripeStock = db.inventory
      .filter((s) => s.item === 'Ripe Coconut')
      .reduce((sum, s) => sum + calcAvailableStock(s), 0);
    const tenderStock = db.inventory
      .filter((s) => s.item === 'Tender Coconut')
      .reduce((sum, s) => sum + calcAvailableStock(s), 0);
    const kopparaiStock = db.inventory
      .filter((s) => s.item === 'Kopparai')
      .reduce((sum, s) => sum + calcAvailableStock(s), 0);
    const huskStock = db.inventory
      .filter((s) => s.item === 'Husk')
      .reduce((sum, s) => sum + calcAvailableStock(s), 0);
    const totalAvailableStock = ripeStock + tenderStock + kopparaiStock + huskStock;

    const todaysSales = db.salesInvoices
      .filter((i) => i.date === today)
      .reduce((s, i) => s + Number(i.grandTotal || 0), 0);
    const monthlySales = db.salesInvoices
      .filter((i) => (i.date || '').startsWith(currentMonth))
      .reduce((s, i) => s + Number(i.grandTotal || 0), 0);

    const supplierLedgers = computeSupplierLedgers(db.farmOwners, db.purchaseBills, db.supplierPayments);
    const farmOwnerPayables = supplierLedgers.reduce((s, l) => s + l.outstanding, 0);

    const buyerLedgers = computeBuyerLedgers(db.buyers, db.salesInvoices, db.buyerPayments);
    const buyerOutstanding = buyerLedgers.reduce((s, l) => s + l.outstanding, 0);

    const pnl = computeProfitAndLoss({
      salesInvoices: db.salesInvoices,
      purchaseBills: db.purchaseBills,
      expenses: db.expenses,
      salaryPayments: db.salaryPayments,
    });

    const totalExpenses = pnl.operatingExpenses + pnl.salaryCost + pnl.directCharges;

    return {
      totalFarmOwners,
      totalBuyers,
      todaysRequests,
      pendingRequests,
      todaysHarvestQty,
      totalAvailableStock,
      ripeStock,
      tenderStock,
      kopparaiStock,
      huskStock,
      todaysSales,
      monthlySales,
      farmOwnerPayables,
      buyerOutstanding,
      totalExpenses,
      netProfit: pnl.netProfit,
      supplierLedgers,
      buyerLedgers,
    };
  }, [db, today, currentMonth]);

  // Chart 1 & 2: Purchase vs Sales & Monthly Sales Overview (grouped by date)
  const purchaseVsSalesData = useMemo(() => {
    const map = {};
    db.purchaseBills.forEach((b) => {
      const key = b.date || 'Unknown';
      if (!map[key]) map[key] = { date: key, purchases: 0, sales: 0 };
      map[key].purchases += Number(b.netPayable || 0);
    });
    db.salesInvoices.forEach((i) => {
      const key = i.date || 'Unknown';
      if (!map[key]) map[key] = { date: key, purchases: 0, sales: 0 };
      map[key].sales += Number(i.grandTotal || 0);
    });
    return Object.values(map)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10)
      .map((d) => ({ ...d, label: formatDate(d.date) }));
  }, [db.purchaseBills, db.salesInvoices]);

  // Chart 3: Coconut Stock by Category
  const stockByCategory = useMemo(
    () => [
      { name: 'Ripe Coconut (KG)', value: metrics.ripeStock },
      { name: 'Tender Coconut (Nuts)', value: metrics.tenderStock },
      { name: 'Kopparai (KG)', value: metrics.kopparaiStock },
      { name: 'Husk (Units)', value: metrics.huskStock },
    ].filter((x) => x.value > 0),
    [metrics]
  );

  // Chart 4: Daily Harvest Trends
  const harvestTrendsData = useMemo(() => {
    const map = {};
    db.harvestRequests.forEach((r) => {
      const dt = r.actualHarvestDate || r.plannedDate || r.requestDate;
      if (!dt) return;
      if (!map[dt]) map[dt] = { date: dt, qty: 0 };
      map[dt].qty += Number(r.harvestedQty || r.expectedQty || 0);
    });
    return Object.values(map)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10)
      .map((d) => ({ ...d, label: formatDate(d.date) }));
  }, [db.harvestRequests]);

  // Chart 5: Payment Collection Trends
  const paymentCollectionData = useMemo(() => {
    const map = {};
    db.buyerPayments.forEach((p) => {
      const dt = p.date;
      if (!map[dt]) map[dt] = { date: dt, collected: 0 };
      map[dt].collected += Number(p.amount || 0);
    });
    return Object.values(map)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({ ...d, label: formatDate(d.date) }));
  }, [db.buyerPayments]);

  // Chart 6: Expense Breakdown
  const expenseBreakdown = useMemo(() => {
    const map = {};
    db.expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [db.expenses]);

  // Widgets
  const recentRequests = db.harvestRequests.slice(0, 5);
  const upcomingSchedule = db.harvestRequests
    .filter((r) => ['Planned', 'Harvest Confirmed'].includes(r.status))
    .slice(0, 5);
  const recentSales = db.salesInvoices.slice(0, 5);
  const pendingDeliveries = db.deliveries.filter((d) => d.status !== 'Delivered').slice(0, 5);
  const outstandingBuyers = metrics.buyerLedgers.filter((l) => l.outstanding > 0).slice(0, 5);
  const pendingFarmers = metrics.supplierLedgers.filter((l) => l.outstanding > 0).slice(0, 5);
  const lowStockLots = db.inventory.filter((s) => {
    const avail = calcAvailableStock(s);
    return avail > 0 && avail < 300;
  });
  const creditAlerts = metrics.buyerLedgers.filter((l) => l.creditBlocked);

  const getFarmerName = (id) => db.farmOwners.find((f) => f.id === id)?.name || id;
  const getBuyerName = (id) => db.buyers.find((b) => b.id === id)?.businessName || id;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('dash.title')}
        description={t('dash.subtitle')}
      />

      {/* Interactive Start-to-End Coconut Trade Workflow Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            End-to-End Coconut Trade Workflow (Click any stage to open)
          </h2>
          <span className="text-[11px] font-semibold text-emerald-700">F01 → F28</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {[
            { step: '1. Masters', count: db.farmOwners.length + db.buyers.length, sub: 'Farmers & Buyers', to: '/masters?tab=farmers' },
            { step: '2. Harvest Req', count: db.harvestRequests.filter((r) => ['New', 'Accepted', 'Planned', 'Harvest Confirmed'].includes(r.status)).length, sub: 'Active Requests', to: '/harvest?tab=requests' },
            { step: '3. Husk / Cargo', count: db.harvestRequests.filter((r) => ['Plucked', 'Husk Removal Planned', 'Husk Removal Pending'].includes(r.status)).length, sub: 'Ripe / Tender', to: '/harvest?tab=husk' },
            { step: '4. Collect & Bill', count: db.harvestRequests.filter((r) => ['Ready for Collection', 'Tender Cargo Booked'].includes(r.status)).length, sub: 'Ready to Bill', to: '/procurement?tab=ripe' },
            { step: '5. Inventory', count: db.inventory.filter((s) => calcAvailableStock(s) > 0).length, sub: 'Active Lots', to: '/inventory?tab=overview' },
            { step: '6. Sales / Orders', count: db.orders.filter((o) => ['Reserved', 'Stock Shortage Request'].includes(o.status)).length, sub: 'Open Orders', to: '/sales?tab=orders' },
            { step: '7. Delivery POD', count: db.deliveries.filter((d) => d.status !== 'Delivered').length, sub: 'Pending POD', to: '/sales?tab=delivery' },
            { step: '8. Settlements', count: db.purchaseBills.filter((b) => b.paymentStatus !== 'Farm Owner Paid').length + db.salesInvoices.filter((i) => i.paymentStatus !== 'Paid').length, sub: 'Due Bills/Inv', to: '/finance?tab=farmer-pay' },
          ].map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => navigate(s.to)}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-emerald-500 hover:bg-emerald-50/60 transition"
            >
              <span className="text-[11px] font-bold text-slate-700 group-hover:text-emerald-800">{s.step}</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-lg font-extrabold text-emerald-700">{s.count}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition" />
              </div>
              <span className="mt-0.5 text-[10px] text-slate-500">{s.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 14 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        <StatCard title={t('dash.kpi.farmers')} value={formatNumber(metrics.totalFarmOwners)} icon={Users} onClick={() => navigate('/masters?tab=farmers')} />
        <StatCard title={t('dash.kpi.buyers')} value={formatNumber(metrics.totalBuyers)} icon={ShoppingBag} onClick={() => navigate('/masters?tab=buyers')} />
        <StatCard title={t('dash.kpi.todays_req')} value={formatNumber(metrics.todaysRequests)} icon={Sprout} tone="blue" onClick={() => navigate('/harvest?tab=requests')} />
        <StatCard title={t('dash.kpi.pending_req')} value={formatNumber(metrics.pendingRequests)} icon={Clock} tone="amber" onClick={() => navigate('/harvest?tab=requests')} />
        <StatCard title={t('dash.kpi.todays_qty')} value={`${formatNumber(metrics.todaysHarvestQty)} nuts`} icon={Sprout} />

        <StatCard title={t('dash.kpi.total_stock')} value={formatNumber(metrics.totalAvailableStock)} subtitle="All categories" icon={Boxes} onClick={() => navigate('/inventory?tab=overview')} />
        <StatCard title={t('dash.kpi.ripe_stock')} value={`${formatNumber(metrics.ripeStock)} KG`} icon={Boxes} tone="emerald" onClick={() => navigate('/inventory?tab=ripe')} />
        <StatCard title={t('dash.kpi.tender_stock')} value={`${formatNumber(metrics.tenderStock)} Nuts`} icon={Boxes} tone="blue" onClick={() => navigate('/inventory?tab=tender')} />
        <StatCard title={t('dash.kpi.todays_sales')} value={formatCurrency(metrics.todaysSales)} icon={IndianRupee} onClick={() => navigate('/sales?tab=direct')} />
        <StatCard title={t('dash.kpi.monthly_sales')} value={formatCurrency(metrics.monthlySales)} icon={TrendingUp} onClick={() => navigate('/reports?tab=sales')} />

        <StatCard title={t('dash.kpi.payables')} value={formatCurrency(metrics.farmOwnerPayables)} icon={Wallet} tone="amber" onClick={() => navigate('/finance?tab=farmer-pay')} />
        <StatCard title={t('dash.kpi.outstanding')} value={formatCurrency(metrics.buyerOutstanding)} icon={Wallet} tone="red" onClick={() => navigate('/finance?tab=buyer-pay')} />
        <StatCard title={t('dash.kpi.expenses')} value={formatCurrency(metrics.totalExpenses)} subtitle="Direct + OpEx + Salary" icon={IndianRupee} tone="slate" onClick={() => navigate('/finance?tab=hr')} />
        <StatCard
          title={t('dash.kpi.net_profit')}
          value={formatCurrency(metrics.netProfit)}
          icon={TrendingUp}
          tone={metrics.netProfit >= 0 ? 'green' : 'red'}
          onClick={() => navigate('/reports?tab=pnl')}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[#1E293B]">Purchase vs Sales Overview</h3>
          <p className="mb-4 text-xs text-[#64748B]">Net payables vs invoiced sales across recent dates</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={purchaseVsSalesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Legend />
                <Bar dataKey="purchases" name="Purchases" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="sales" name="Sales" fill="#176B45" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[#1E293B]">Monthly Sales & Collection Trend</h3>
          <p className="mb-4 text-xs text-[#64748B]">Buyer payment collections over time</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={paymentCollectionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Area type="monotone" dataKey="collected" name="Payments Collected" stroke="#2FA66A" fill="#EAF5ED" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[#1E293B]">Coconut Stock by Category</h3>
          <p className="mb-2 text-xs text-[#64748B]">Current available stock distribution</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stockByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={72} label={{ fontSize: 10 }}>
                  {stockByCategory.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[#1E293B]">Daily Harvest Trends</h3>
          <p className="mb-2 text-xs text-[#64748B]">Harvested / planned nuts by date</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={harvestTrendsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area type="monotone" dataKey="qty" name="Nuts" stroke="#176B45" fill="#EAF5ED" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[#1E293B]">Expense Breakdown</h3>
          <p className="mb-2 text-xs text-[#64748B]">Operating expenses by category</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseBreakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={85} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Bar dataKey="value" name="Amount" fill="#2FA66A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Recent Harvest Requests */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Recent Harvest Requests</h3>
            <button onClick={() => navigate('/harvest/requests')} className="inline-flex items-center gap-1 text-xs font-medium text-[#176B45] hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentRequests.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-[#1E293B]">{r.id} • {getFarmerName(r.farmerId)}</p>
                  <p className="text-[#64748B]">{r.coconutType || 'Pending Type'} • {formatNumber(r.expectedQty)} nuts</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Harvest Schedule */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Upcoming Harvest Schedule</h3>
            <button onClick={() => navigate('/harvest/daily-plan')} className="inline-flex items-center gap-1 text-xs font-medium text-[#176B45] hover:underline">
              Daily Plan <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingSchedule.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">No upcoming scheduled harvests.</p>
            ) : (
              upcomingSchedule.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#1E293B]">{getFarmerName(r.farmerId)}</p>
                    <p className="text-[#64748B]">Planned: {formatDate(r.plannedDate)} • {formatNumber(r.expectedQty)} nuts</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Sales & Pending Deliveries */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Recent Sales Invoices</h3>
            <button onClick={() => navigate('/sales/invoices')} className="inline-flex items-center gap-1 text-xs font-medium text-[#176B45] hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentSales.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-[#1E293B]">{inv.id} • {getBuyerName(inv.buyerId)}</p>
                  <p className="text-[#64748B]">{formatDate(inv.date)} • {formatCurrency(inv.grandTotal)}</p>
                </div>
                <StatusBadge status={inv.paymentStatus} />
              </div>
            ))}
          </div>
        </div>

        {/* Pending Deliveries + Alerts */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1E293B]">Pending Deliveries</h3>
              <button onClick={() => navigate('/delivery/confirmation')} className="inline-flex items-center gap-1 text-xs font-medium text-[#176B45] hover:underline">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {pendingDeliveries.length === 0 ? (
              <p className="text-xs text-[#64748B]">All deliveries completed.</p>
            ) : (
              pendingDeliveries.map((del) => (
                <div key={del.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <span className="flex items-center gap-2 font-medium text-[#1E293B]">
                    <Truck className="h-3.5 w-3.5 text-[#176B45]" />
                    {del.invoiceId} • {getBuyerName(del.buyerId)}
                  </span>
                  <StatusBadge status={del.status} />
                </div>
              ))
            )}
          </div>

          <div className="border-t border-slate-100 pt-3">
            <h3 className="mb-2 text-sm font-semibold text-[#1E293B]">Credit Limit & Overdue Alerts</h3>
            {creditAlerts.length === 0 ? (
              <p className="text-xs text-[#64748B]">No buyers over credit limit or overdue.</p>
            ) : (
              <div className="space-y-1.5">
                {creditAlerts.map((l) => (
                  <div key={l.buyer.id} className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">
                    <span className="flex items-center gap-1.5 font-medium">
                      <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
                      {l.buyer.businessName}
                    </span>
                    <span className="font-semibold">
                      Due: {formatCurrency(l.outstanding)} {l.isOverdue ? '(Overdue)' : '(Limit)'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Outstanding Buyer Payments */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Outstanding Buyer Payments</h3>
            <button onClick={() => navigate('/finance/buyer-payments')} className="inline-flex items-center gap-1 text-xs font-medium text-[#176B45] hover:underline">
              Collect <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {outstandingBuyers.map((l) => (
              <div key={l.buyer.id} className="flex items-center justify-between py-2 text-xs">
                <span className="font-medium text-[#1E293B]">{l.buyer.businessName}</span>
                <span className="font-semibold text-red-600">{formatCurrency(l.outstanding)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Farm Owner Payments & Low Stock */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1E293B]">Pending Farm Owner Payments</h3>
              <button onClick={() => navigate('/finance/farm-owner-payments')} className="inline-flex items-center gap-1 text-xs font-medium text-[#176B45] hover:underline">
                Settle <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {pendingFarmers.map((l) => (
                <div key={l.farmer.id} className="flex items-center justify-between py-2 text-xs">
                  <span className="font-medium text-[#1E293B]">{l.farmer.name}</span>
                  <span className="font-semibold text-amber-700">{formatCurrency(l.outstanding)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <h3 className="mb-2 text-sm font-semibold text-[#1E293B]">Low Stock Alerts (&lt;300 units)</h3>
            {lowStockLots.length === 0 ? (
              <p className="text-xs text-[#64748B]">All active stock lots are healthy.</p>
            ) : (
              lowStockLots.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-1 text-xs">
                  <span className="text-[#1E293B]">{s.id} ({s.item} - {s.grade})</span>
                  <span className="font-semibold text-amber-700">{calcAvailableStock(s)} {s.unit}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
