import React, { useState, useMemo, useEffect } from 'react';
import { Outlet, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  LayoutDashboard,
  Users,
  Sprout,
  Scale,
  Boxes,
  ShoppingBag,
  Wallet,
  BarChart3,
  Settings,
  ChevronDown,
  Menu,
  X,
  Bell,
  Search,
  Leaf,
  AlertCircle,
  Store,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Languages,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { calcAvailableStock } from '../utils/calculations';
import { computeBuyerLedgers, computeSupplierLedgers } from '../services/ledgerService';
import {
  getRolePermissions,
  filterModulesByPermissions,
  canAccessSubmenu,
  mapDesignationToRole,
} from '../utils/roleAccess';

const MODULES = [
  {
    id: 'dashboard',
    labelKey: 'nav.dashboard',
    section: 'OVERVIEW',
    icon: LayoutDashboard,
    to: '/',
    submenus: [
      { id: 'overview', labelKey: 'sub.overview', badge: 'F28', to: '/' },
    ],
  },
  {
    id: 'masters',
    labelKey: 'nav.masters',
    section: 'SETUP & MASTERS (F01–F04)',
    icon: Users,
    to: '/masters?tab=farmers',
    submenus: [
      { id: 'farmers', labelKey: 'sub.farmers', badge: 'F02', to: '/masters?tab=farmers' },
      { id: 'farms', labelKey: 'sub.farms', badge: 'F02', to: '/masters?tab=farms' },
      { id: 'buyers', labelKey: 'sub.buyers', badge: 'F04', to: '/masters?tab=buyers' },
      { id: 'pluckers', labelKey: 'sub.pluckers', badge: 'F03', to: '/masters?tab=pluckers' },
      { id: 'husk', labelKey: 'sub.husk_removers', badge: 'F03', to: '/masters?tab=husk' },
      { id: 'vehicles', labelKey: 'sub.vehicles', badge: 'F03', to: '/masters?tab=vehicles' },
    ],
  },
  {
    id: 'harvest',
    labelKey: 'nav.harvest',
    section: 'HARVEST OPS (F05–F12)',
    icon: Sprout,
    to: '/harvest?tab=requests',
    submenus: [
      { id: 'requests', labelKey: 'sub.requests', badge: 'F05–10', to: '/harvest?tab=requests' },
      { id: 'daily', labelKey: 'sub.daily', badge: 'F08', to: '/harvest?tab=daily' },
      { id: 'husk', labelKey: 'sub.husk_removal', badge: 'F11–12', to: '/harvest?tab=husk' },
    ],
  },
  {
    id: 'procurement',
    labelKey: 'nav.procurement',
    section: 'PROCUREMENT (F13–F17)',
    icon: Scale,
    to: '/procurement?tab=ripe',
    submenus: [
      { id: 'ripe', labelKey: 'sub.ripe_proc', badge: 'F13–14', to: '/procurement?tab=ripe' },
      { id: 'tender', labelKey: 'sub.tender_proc', badge: 'F16–17', to: '/procurement?tab=tender' },
      { id: 'bills', labelKey: 'sub.bills', badge: 'F15', to: '/procurement?tab=bills' },
    ],
  },
  {
    id: 'inventory',
    labelKey: 'nav.inventory',
    section: 'STOCK & WAREHOUSE (F18)',
    icon: Boxes,
    to: '/inventory?tab=overview',
    submenus: [
      { id: 'overview', labelKey: 'sub.all_stock', badge: 'F18', to: '/inventory?tab=overview' },
      { id: 'ripe', labelKey: 'sub.ripe_stock', to: '/inventory?tab=ripe' },
      { id: 'tender', labelKey: 'sub.tender_stock', to: '/inventory?tab=tender' },
      { id: 'kopparai', labelKey: 'sub.kopparai_stock', to: '/inventory?tab=kopparai' },
      { id: 'husk', labelKey: 'sub.husk_stock', to: '/inventory?tab=husk' },
      { id: 'movements', labelKey: 'sub.movements', to: '/inventory?tab=movements' },
      { id: 'reservations', labelKey: 'sub.reservations', badge: 'F22', to: '/inventory?tab=reservations' },
    ],
  },
  {
    id: 'sales',
    labelKey: 'nav.sales',
    section: 'COMMERCE & POD (F20–F25)',
    icon: ShoppingBag,
    to: '/sales?tab=catalogue',
    submenus: [
      { id: 'catalogue', labelKey: 'sub.catalogue', badge: 'F20', to: '/sales?tab=catalogue' },
      { id: 'orders', labelKey: 'sub.orders', badge: 'F22', to: '/sales?tab=orders' },
      { id: 'direct', labelKey: 'sub.direct', badge: 'F24', to: '/sales?tab=direct' },
      { id: 'delivery', labelKey: 'sub.delivery', badge: 'F25', to: '/sales?tab=delivery' },
      { id: 'offers', labelKey: 'sub.offers', badge: 'F21', to: '/sales?tab=offers' },
    ],
  },
  {
    id: 'finance',
    labelKey: 'nav.finance',
    section: 'ACCOUNTS & HR (F19, F26–F28)',
    icon: Wallet,
    to: '/finance?tab=farmer-pay',
    submenus: [
      { id: 'farmer-pay', labelKey: 'sub.farmer_pay', badge: 'F19', to: '/finance?tab=farmer-pay' },
      { id: 'buyer-pay', labelKey: 'sub.buyer_pay', badge: 'F26', to: '/finance?tab=buyer-pay' },
      { id: 'ledgers', labelKey: 'sub.ledgers', badge: 'F28', to: '/finance?tab=ledgers' },
      { id: 'hr', labelKey: 'sub.hr', badge: 'F27', to: '/finance?tab=hr' },
    ],
  },
  {
    id: 'reports',
    labelKey: 'nav.reports',
    section: 'ANALYTICS & P&L (F28)',
    icon: BarChart3,
    to: '/reports?tab=pnl',
    submenus: [
      { id: 'pnl', labelKey: 'sub.pnl', badge: 'F28', to: '/reports?tab=pnl' },
      { id: 'harvest', labelKey: 'sub.rep_harvest', to: '/reports?tab=harvest' },
      { id: 'procurement', labelKey: 'sub.rep_proc', to: '/reports?tab=procurement' },
      { id: 'inventory', labelKey: 'sub.rep_inv', to: '/reports?tab=inventory' },
      { id: 'sales', labelKey: 'sub.rep_sales', to: '/reports?tab=sales' },
      { id: 'payments', labelKey: 'sub.rep_pay', to: '/reports?tab=payments' },
    ],
  },
  {
    id: 'settings',
    labelKey: 'nav.settings',
    section: 'CONFIGURATION',
    icon: Settings,
    to: '/settings?tab=business',
    submenus: [
      { id: 'business', labelKey: 'sub.business', badge: 'F01', to: '/settings?tab=business' },
      { id: 'charges', labelKey: 'sub.charges', badge: 'F18', to: '/settings?tab=charges' },
      { id: 'grades', labelKey: 'sub.grades', badge: 'F14', to: '/settings?tab=grades' },
      { id: 'slabs', labelKey: 'sub.slabs', badge: 'F23', to: '/settings?tab=slabs' },
      { id: 'roles', labelKey: 'sub.roles', to: '/settings?tab=roles' },
      { id: 'backup', labelKey: 'sub.backup', to: '/settings?tab=backup' },
    ],
  },
];

export default function AppLayout() {
  const { db, updateTraderProfile, resetDemoData, clearToEmptyWorkspace, lang, toggleLang, t } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [confirmLoadDummy, setConfirmLoadDummy] = useState(false);
  const [confirmRemoveDummy, setConfirmRemoveDummy] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [railSearch, setRailSearch] = useState('');

  const activeRole = db.traderProfile?.activeRole || 'Owner';
  const activePermissions = useMemo(
    () => getRolePermissions(db, activeRole),
    [db, activeRole]
  );
  const visibleModules = useMemo(
    () => filterModulesByPermissions(MODULES, activePermissions),
    [activePermissions]
  );
  const activeEmployee = useMemo(
    () => (db.employees || []).find((e) => e.id === db.traderProfile?.activeEmployeeId) || null,
    [db.employees, db.traderProfile?.activeEmployeeId]
  );
  const displayUserName = activeEmployee ? activeEmployee.name : (db.traderProfile?.contactPerson || 'Trader');
  const displayUserInitials = displayUserName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'VB';

  const activeModule = useMemo(() => {
    if (location.pathname === '/') return visibleModules[0] || MODULES[0];
    return (
      visibleModules.find((m) => m.to !== '/' && location.pathname.startsWith(m.to.split('?')[0])) ||
      visibleModules[0] ||
      MODULES[0]
    );
  }, [location.pathname, visibleModules]);

  const currentTab = searchParams.get('tab') || activeModule.submenus[0]?.id;

  useEffect(() => {
    if (location.pathname === '/') return;
    const matchedMod = MODULES.find((m) => m.to !== '/' && location.pathname.startsWith(m.to.split('?')[0]));
    if (!matchedMod) return;
    const reqTab = searchParams.get('tab') || matchedMod.submenus[0]?.id;
    const allowed = canAccessSubmenu(activePermissions, matchedMod.id, reqTab);
    if (!allowed) {
      navigate(visibleModules[0]?.to || '/', { replace: true });
    }
  }, [location.pathname, searchParams, activePermissions, visibleModules, navigate]);

  const visibleSubmenus = useMemo(() => {
    const q = railSearch.trim().toLowerCase();
    if (!q) return activeModule.submenus;
    return visibleModules.flatMap((m) =>
      m.submenus
        .filter((s) => t(s.labelKey).toLowerCase().includes(q) || t(m.labelKey).toLowerCase().includes(q))
        .map((s) => ({ ...s, moduleLabel: t(m.labelKey) }))
    );
  }, [railSearch, activeModule, visibleModules, t]);

  const nextStageInfo = useMemo(() => {
    const newReq = db.harvestRequests.filter((r) => r.status === 'New').length;
    if (newReq > 0) return { label: `${newReq} New Harvest Req`, to: '/harvest?tab=requests' };
    const ready = db.harvestRequests.filter((r) => r.status === 'Ready for Collection').length;
    if (ready > 0) return { label: `${ready} Ready to Collect`, to: '/procurement?tab=ripe' };
    const pendingDel = db.deliveries.filter((d) => d.status !== 'Delivered').length;
    if (pendingDel > 0) return { label: `${pendingDel} Pending Delivery`, to: '/sales?tab=delivery' };
    return { label: 'Open Buyer Portal', to: '/buyer-portal' };
  }, [db]);

  const notifications = useMemo(() => {
    const items = [];
    const newReqs = db.harvestRequests.filter((r) => r.status === 'New');
    if (newReqs.length > 0) {
      items.push({
        id: 'new-reqs',
        title: `${newReqs.length} New Harvest Request(s)`,
        desc: 'Awaiting acceptance and coconut type selection (F06)',
        to: '/harvest?tab=requests',
        tone: 'green',
      });
    }
    const newBuyerOrders = db.orders.filter(
      (o) => o.source === 'Buyer Portal' && ['Reserved', 'Stock Shortage Request'].includes(o.status)
    );
    if (newBuyerOrders.length > 0) {
      items.push({
        id: 'buyer-orders',
        title: `${newBuyerOrders.length} Buyer Portal Order(s)`,
        desc: 'Ready to invoice or resolve stock shortage',
        to: '/sales?tab=orders',
        tone: 'green',
      });
    }
    const buyerLedgers = computeBuyerLedgers(db.buyers, db.salesInvoices, db.buyerPayments);
    const blockedBuyers = buyerLedgers.filter((b) => b.creditBlocked);
    if (blockedBuyers.length > 0) {
      items.push({
        id: 'credit-alerts',
        title: `${blockedBuyers.length} Buyer Credit / Overdue Alert(s)`,
        desc: blockedBuyers.map((b) => b.buyer.businessName).slice(0, 2).join(', '),
        to: '/finance?tab=ledgers',
        tone: 'red',
      });
    }
    const lowStock = db.inventory.filter((s) => {
      const avail = calcAvailableStock(s);
      return avail > 0 && avail < 250;
    });
    if (lowStock.length > 0) {
      items.push({
        id: 'low-stock',
        title: `${lowStock.length} Low Stock Lot(s)`,
        desc: 'Available stock below 250 units',
        to: '/inventory?tab=overview',
        tone: 'amber',
      });
    }
    const supplierLedgers = computeSupplierLedgers(db.farmOwners, db.purchaseBills, db.supplierPayments);
    const unpaidFarmers = supplierLedgers.filter((s) => s.outstanding > 0);
    if (unpaidFarmers.length > 0) {
      items.push({
        id: 'farmer-payables',
        title: `${unpaidFarmers.length} Farm Owner Payable(s)`,
        desc: 'Pending settlement in Farm Owner Payments',
        to: '/finance?tab=farmer-pay',
        tone: 'amber',
      });
    }
    return items;
  }, [db]);

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    db.farmOwners
      .filter((f) => f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q) || f.village.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((f) => results.push({ label: f.name, sub: `Farm Owner • ${f.village}`, to: '/masters?tab=farmers' }));
    db.buyers
      .filter((b) => b.businessName.toLowerCase().includes(q) || b.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((b) => results.push({ label: b.businessName, sub: `Buyer • ${b.buyerType}`, to: '/masters?tab=buyers' }));
    db.harvestRequests
      .filter((r) => r.id.toLowerCase().includes(q) || r.status.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((r) => results.push({ label: r.id, sub: `Harvest Request • ${r.status}`, to: '/harvest?tab=requests' }));
    db.salesInvoices
      .filter((i) => i.id.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((i) => results.push({ label: i.id, sub: `Sales Invoice • ₹${i.grandTotal}`, to: '/sales?tab=direct' }));
    return results;
  }, [globalQuery, db]);

  const dualRailContent = (
    <div className="flex h-full">
      {/* Left Icon Rail (w-16, bg-[#042428]) — Main Modules */}
      <div className="flex w-16 shrink-0 flex-col items-center border-r border-[#0d444b] bg-[#042428] py-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#f59e0b] text-slate-950 shadow-sm hover:opacity-95"
          title="Velaan Bay Agent Portal"
        >
          <Leaf className="h-5 w-5" />
        </button>

        <div className="flex flex-1 flex-col items-center gap-2 overflow-y-auto px-2">
          {visibleModules.map((mod) => {
            const Icon = mod.icon;
            const isActive = activeModule.id === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  setRailSearch('');
                  navigate(mod.to);
                  setMobileOpen(false);
                }}
                title={t(mod.labelKey)}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                  isActive
                    ? 'bg-[#f59e0b] text-slate-950 shadow-sm'
                    : 'text-[#4dd0c0] hover:bg-[#072f34] hover:text-white'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => navigate('/buyer-portal')}
          title="Open Buyer Portal Storefront"
          className="mt-2 flex h-10 w-10 items-center justify-center rounded-xl border border-[#0d444b] bg-[#083238] text-[#f59e0b] hover:bg-[#0d444b] transition"
        >
          <Store className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Expanded Submenu Panel (w-[220px] sm:w-[240px], bg-[#05282d]) — Context Sub-Menus */}
      <div className="flex w-[220px] sm:w-[240px] flex-col border-r border-[#0d444b] bg-[#05282d] text-white">
        <div className="flex items-center justify-between border-b border-[#0d444b] px-4 py-3.5">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-white">
              {db.traderProfile?.businessName || 'Velaan Bay Traders'}
            </p>
            <p className="truncate text-[11px] text-[#4dd0c0]/80">{t(activeModule.labelKey)}</p>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1 text-[#4dd0c0] hover:bg-[#083238] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Dark Sidebar Search across all Sub-menus */}
        <div className="px-3 pt-3 pb-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4dd0c0]/70" />
            <input
              type="text"
              value={railSearch}
              onChange={(e) => setRailSearch(e.target.value)}
              placeholder={t('app.search_submenus')}
              className="w-full rounded-xl border border-[#0d444b] bg-[#083238] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-[#4dd0c0]/60 focus:border-[#f59e0b] focus:outline-none"
            />
          </div>
        </div>

        <div className="px-4 pt-2 pb-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#f59e0b]">
            {railSearch.trim() ? 'SEARCH RESULTS' : activeModule.section}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-1.5 space-y-1">
          {visibleSubmenus.map((sub, idx) => {
            const isSubActive = !railSearch.trim() && currentTab === sub.id;
            return (
              <button
                key={`${sub.to}-${idx}`}
                type="button"
                onClick={() => {
                  setRailSearch('');
                  navigate(sub.to);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                  isSubActive
                    ? 'bg-[#f59e0b] text-slate-950 shadow-sm'
                    : 'text-[#4dd0c0] hover:bg-[#083238] hover:text-white'
                }`}
              >
                <span className="truncate flex items-center gap-1.5">
                  <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${isSubActive ? 'text-slate-950' : 'text-[#4dd0c0]/60'}`} />
                  {sub.moduleLabel ? `${sub.moduleLabel}: ${t(sub.labelKey)}` : t(sub.labelKey)}
                </span>
                {sub.badge && (
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                      isSubActive ? 'bg-slate-950/15 text-slate-950' : 'bg-[#083238] text-[#4dd0c0]/80'
                    }`}
                  >
                    {sub.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Next Stage Card + Profile Chip */}
        <div className="border-t border-[#0d444b] p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => navigate(nextStageInfo.to)}
            className="flex w-full items-center justify-between rounded-xl border border-[#0d444b] bg-[#083238] px-3 py-2.5 text-left hover:border-[#f59e0b]/60 transition"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#f59e0b]">{t('app.next_stage')}</p>
              <p className="text-xs font-semibold text-white">{nextStageInfo.label}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-[#4dd0c0]" />
          </button>

          <div className="flex items-center gap-2.5 rounded-xl bg-[#083238] border border-[#0d444b] px-3 py-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f59e0b] text-xs font-bold text-slate-950">
              {displayUserInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{displayUserName}</p>
              <p className="truncate text-[10px] text-[#4dd0c0]/80">
                {activeRole} • {visibleModules.length}/{MODULES.length} modules
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-800">
      <aside className="hidden lg:block shrink-0 no-print">{dualRailContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 shrink-0">{dualRailContent}</aside>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 no-print">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} className="rounded-xl bg-[#042428] p-2 text-[#f59e0b] lg:hidden">
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative hidden sm:block w-72 md:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder={t('app.search_placeholder')}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-40 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  {searchResults.map((res, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setGlobalQuery('');
                        navigate(res.to);
                      }}
                      className="flex w-full flex-col rounded-xl px-3 py-2 text-left hover:bg-emerald-50"
                    >
                      <span className="text-xs font-bold text-slate-800">{res.label}</span>
                      <span className="text-[11px] text-slate-500">{res.sub}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              title="Switch Language (English / தமிழ்)"
            >
              <Languages className="h-3.5 w-3.5 text-emerald-700" />
              <span>{lang === 'en' ? 'தமிழ்' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/buyer-portal')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition"
            >
              <Store className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('app.buyer_portal')}</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifs((v) => !v);
                  setShowProfile(false);
                }}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4.5 w-4.5" />
                {notifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                    {notifications.length}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 top-12 z-40 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Alerts</span>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      {notifications.length}
                    </span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">All caught up!</p>
                  ) : (
                    <div className="space-y-1.5">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setShowNotifs(false);
                            navigate(n.to);
                          }}
                          className="flex w-full items-start gap-2.5 rounded-xl p-2 text-left hover:bg-slate-50"
                        >
                          <AlertCircle className={`mt-0.5 h-4 w-4 shrink-0 ${n.tone === 'red' ? 'text-rose-600' : n.tone === 'amber' ? 'text-amber-500' : 'text-emerald-700'}`} />
                          <div>
                            <p className="text-xs font-bold text-slate-800">{n.title}</p>
                            <p className="text-[11px] text-slate-500">{n.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowProfile((v) => !v);
                  setShowNotifs(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#042428] text-xs font-bold text-[#f59e0b]">
                  {displayUserInitials}
                </div>
                <div className="text-left">
                  <p className="hidden sm:block text-xs font-bold text-slate-800">{displayUserName}</p>
                  <p className="text-[10px] font-semibold text-emerald-700">
                    {activeRole} ({visibleModules.length}/{MODULES.length})
                  </p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {showProfile && (
                <div className="absolute right-0 top-12 z-40 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="text-xs font-bold text-slate-800">{db.traderProfile?.businessName}</p>
                    <p className="text-[11px] text-slate-500">
                      {activeEmployee ? `${activeEmployee.name} (${activeEmployee.designation})` : (db.traderProfile?.email || 'Owner Account')}
                    </p>
                  </div>
                  <div className="px-2 py-2">
                    <p className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Switch Role</p>
                    {(db.settings?.userRoles || [
                      { id: 'ROLE-1', name: 'Owner' },
                      { id: 'ROLE-2', name: 'Field Supervisor' },
                      { id: 'ROLE-3', name: 'Accounts' },
                      { id: 'ROLE-4', name: 'Driver' },
                    ]).map((r) => (
                      <button
                        key={r.id || r.name}
                        type="button"
                        onClick={() => {
                          updateTraderProfile({ activeRole: r.name, activeEmployeeId: '' });
                          setShowProfile(false);
                          toast.success(`Switched to ${r.name} access`);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold ${
                          activeRole === r.name && !activeEmployee ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{r.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {filterModulesByPermissions(MODULES, getRolePermissions(db, r.name)).length} mod
                        </span>
                      </button>
                    ))}
                  </div>
                  {(db.employees || []).filter((e) => e.status === 'Active').length > 0 && (
                    <div className="border-t border-slate-100 px-2 py-2">
                      <p className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Login as Employee</p>
                      <div className="max-h-36 overflow-y-auto space-y-0.5">
                        {db.employees
                          .filter((e) => e.status === 'Active')
                          .map((emp) => {
                            const mappedRole = mapDesignationToRole(emp.designation, db.settings?.userRoles);
                            const isEmpActive = activeEmployee?.id === emp.id;
                            return (
                              <button
                                key={emp.id}
                                type="button"
                                onClick={() => {
                                  updateTraderProfile({ activeRole: mappedRole, activeEmployeeId: emp.id });
                                  setShowProfile(false);
                                  toast.success(`Signed in as ${emp.name} (${mappedRole})`);
                                }}
                                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs ${
                                  isEmpActive ? 'bg-emerald-50 font-bold text-emerald-800' : 'text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <span className="truncate">{emp.name}</span>
                                <span className="ml-2 shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                                  {mappedRole}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                  {canAccessSubmenu(activePermissions, 'settings', 'business') && (
                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfile(false);
                          navigate('/settings?tab=roles');
                        }}
                        className="block w-full rounded-xl px-3 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Manage Roles & Employee Access
                      </button>
                    </div>
                  )}
                  <div className="border-t border-slate-100 px-2 pt-2 pb-1">
                    <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Demo Data</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfile(false);
                          setConfirmLoadDummy(true);
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                      >
                        <RotateCcw className="h-3 w-3" /> Add Dummy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfile(false);
                          setConfirmRemoveDummy(true);
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition"
                      >
                        <Trash2 className="h-3 w-3" /> Remove Dummy
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <ConfirmDialog
          open={confirmLoadDummy}
          onClose={() => setConfirmLoadDummy(false)}
          title="Load Dummy Data"
          message="This will load the full Tamil Nadu coconut trader sample dataset into LocalStorage."
          confirmText="Add Dummy Data"
          tone="amber"
          onConfirm={() => {
            resetDemoData();
            toast.success('Dummy sample data loaded!');
          }}
        />
        <ConfirmDialog
          open={confirmRemoveDummy}
          onClose={() => setConfirmRemoveDummy(false)}
          title="Remove Dummy Data"
          message="This will clear all saved records and leave an empty workspace to add real data."
          confirmText="Remove Dummy Data"
          onConfirm={() => {
            clearToEmptyWorkspace();
            toast.success('All dummy data removed.');
          }}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
