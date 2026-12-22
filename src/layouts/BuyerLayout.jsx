import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Leaf,
  Search,
  Bell,
  Heart,
  ShoppingCart,
  User,
  ArrowRight,
  ChevronDown,
  Package,
  ClipboardList,
  CreditCard,
  Home,
  Languages,
  Truck,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { safeGet, safeSet } from '../services/storageService';

export const BUYER_CART_KEY = 'vela_buyer_cart';
export const ACTIVE_BUYER_KEY = 'vela_active_buyer_id';
export const BUYER_WISHLIST_KEY = 'vela_buyer_wishlist';

const CATEGORIES = [
  { id: 'All Farm Produce', key: 'bp.cat.all' },
  { id: 'Ripe Coconut', key: 'bp.cat.ripe' },
  { id: 'Tender Coconut', key: 'bp.cat.tender' },
  { id: 'Kopparai', key: 'bp.cat.kopparai' },
  { id: 'Husk', key: 'bp.cat.husk' },
];

export default function BuyerLayout() {
  const { db, lang, toggleLang, t } = useApp();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Farm Produce');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);

  const [activeBuyerId, setActiveBuyerId] = useState(() => {
    const saved = safeGet(ACTIVE_BUYER_KEY, null);
    if (saved && db.buyers.some((b) => b.id === saved)) return saved;
    return db.buyers[0]?.id || '';
  });

  const [cart, setCart] = useState(() => safeGet(BUYER_CART_KEY, []));
  const [wishlist, setWishlist] = useState(() => safeGet(BUYER_WISHLIST_KEY, []));

  useEffect(() => {
    if (db.buyers.length === 0) {
      if (activeBuyerId) setActiveBuyerId('');
      return;
    }
    if (!activeBuyerId || !db.buyers.some((b) => b.id === activeBuyerId)) {
      setActiveBuyerId(db.buyers[0].id);
    }
  }, [db.buyers, activeBuyerId]);

  useEffect(() => {
    safeSet(ACTIVE_BUYER_KEY, activeBuyerId);
  }, [activeBuyerId]);
  useEffect(() => {
    safeSet(BUYER_CART_KEY, cart);
  }, [cart]);
  useEffect(() => {
    safeSet(BUYER_WISHLIST_KEY, wishlist);
  }, [wishlist]);

  const activeBuyer = db.buyers.find((b) => b.id === activeBuyerId) || null;
  const cartCount = cart.reduce((s, item) => s + Number(item.quantity || 0), 0);

  const buyerNotifications = activeBuyer
    ? [
        ...db.deliveries
          .filter((d) => d.buyerId === activeBuyer.id && ['Ready to Dispatch', 'Dispatched', 'Delivered'].includes(d.status))
          .slice(0, 5)
          .map((d) => ({
            id: `del-${d.id}`,
            title:
              d.status === 'Delivered'
                ? `Order ${d.orderId} Delivered`
                : d.status === 'Dispatched'
                ? `Order ${d.orderId} Dispatched`
                : `Order ${d.orderId} Ready to Dispatch`,
            desc:
              d.status === 'Delivered'
                ? `Delivered on ${d.deliveryDate || ''} • POD verified`
                : d.status === 'Dispatched'
                ? `Driver: ${d.driverName || 'Assigned'} • On the way`
                : 'Payment verified • Preparing vehicle',
            status: d.status,
            to: '/buyer-portal/orders',
          })),
        ...db.orders
          .filter((o) => o.buyerId === activeBuyer.id && o.paymentStatus === 'Pending Payment')
          .map((o) => ({
            id: `pay-${o.id}`,
            title: `Complete UPI Payment for ${o.id}`,
            desc: '5-minute stock lock active',
            status: 'Pending Payment',
            to: '/buyer-portal/orders',
          })),
        ...db.orders
          .filter((o) => o.buyerId === activeBuyer.id && o.status === 'Restocked & Notified')
          .map((o) => ({
            id: `restock-${o.id}`,
            title: `${o.items?.[0]?.productName || 'Product'} is Back in Stock!`,
            desc: 'Restocked by Agent • Ready to order now',
            status: 'Restocked & Notified',
            to: '/buyer-portal/products',
          })),
      ]
    : [];

  const addToCart = (product, quantity) => {
    const qty = Number(quantity || 1);
    if (qty <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) return prev.map((i) => (i.productId === product.id ? { ...i, quantity: i.quantity + qty } : i));
      return [...prev, { productId: product.id, quantity: qty }];
    });
  };

  const updateCartQty = (productId, quantity) => {
    const qty = Number(quantity || 0);
    if (qty <= 0) setCart((prev) => prev.filter((i) => i.productId !== productId));
    else setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i)));
  };

  const toggleWishlist = (productId) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const clearCart = () => setCart([]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate('/buyer-portal/products');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* 1. Top Announcement Strip */}
      <div className="bg-[#05282d] text-emerald-200 text-[11px] py-1.5 px-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="truncate font-medium">
            {t('bp.announcement')}
          </span>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1 font-bold text-[#f59e0b] hover:underline shrink-0"
          >
            {t('bp.switch_agent')} <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* 2. White Sticky Storefront Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand */}
          <div
            onClick={() => navigate('/buyer-portal')}
            className="flex cursor-pointer items-center gap-2.5 shrink-0"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
              <Leaf className="h-5 w-5" />
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-slate-900">{t('bp.market_title')}</p>
              <p className="text-[11px] text-slate-500">{db.traderProfile?.businessName}</p>
            </div>
          </div>

          {/* Centered Pill Search Bar with Green Search Button */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-lg">
            <div className="relative flex w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('bp.search_placeholder')}
                className="w-full rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-xs sm:text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-r-xl bg-emerald-700 hover:bg-emerald-800 px-4 text-xs font-bold text-white transition"
              >
                {t('bp.search_btn')}
              </button>
            </div>
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              title="Switch Language (English / தமிழ்)"
            >
              <Languages className="h-3.5 w-3.5 text-emerald-700" />
              <span>{lang === 'en' ? 'தமிழ்' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/buyer-portal/orders')}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ClipboardList className="h-3.5 w-3.5 text-emerald-700" /> {t('bp.orders')}
            </button>

            {/* Buyer Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifs((v) => !v);
                  setShowProfileMenu(false);
                }}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
                title="Dispatch & Delivery Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {buyerNotifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-700 text-[10px] font-bold text-white">
                    {buyerNotifications.length}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Order & Delivery Updates
                    </span>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      {buyerNotifications.length}
                    </span>
                  </div>
                  {buyerNotifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">No dispatch or delivery updates yet.</p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto space-y-1.5">
                      {buyerNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setShowNotifs(false);
                            navigate(n.to);
                          }}
                          className="flex w-full items-start gap-2.5 rounded-xl p-2 text-left hover:bg-slate-50"
                        >
                          {n.status === 'Delivered' ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                          ) : n.status === 'Pending Payment' ? (
                            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                          ) : (
                            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                          )}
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

            <button
              type="button"
              onClick={() => navigate('/buyer-portal/products')}
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              title="Wishlist"
            >
              <Heart className={`h-4.5 w-4.5 ${wishlist.length > 0 ? 'fill-rose-500 text-rose-500' : ''}`} />
              {wishlist.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/buyer-portal/cart')}
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              title="Cart"
            >
              <ShoppingCart className="h-4.5 w-4.5 text-emerald-700" />
              {cart.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#f59e0b] text-[10px] font-bold text-slate-950">
                  {cart.length}
                </span>
              )}
            </button>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProfileMenu((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <User className="h-4 w-4 text-emerald-700" />
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {activeBuyer?.name || 'Buyer'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                  {db.buyers.length > 0 && (
                    <div className="border-b border-slate-100 px-2 py-2">
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Active Buyer Account
                      </label>
                      <select
                        value={activeBuyerId}
                        onChange={(e) => setActiveBuyerId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        {db.buyers.map((b) => (
                          <option key={b.id} value={b.id}>{b.businessName}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="py-1 space-y-0.5 text-xs font-semibold">
                    <button onClick={() => { setShowProfileMenu(false); navigate('/buyer-portal'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-emerald-50"><Home className="h-3.5 w-3.5" /> {t('bp.home')}</button>
                    <button onClick={() => { setShowProfileMenu(false); navigate('/buyer-portal/orders'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-emerald-50"><ClipboardList className="h-3.5 w-3.5" /> {t('bp.my_orders')}</button>
                    <button onClick={() => { setShowProfileMenu(false); navigate('/buyer-portal/payments'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-emerald-50"><CreditCard className="h-3.5 w-3.5" /> {t('bp.payments')}</button>
                    <button onClick={() => { setShowProfileMenu(false); navigate('/buyer-portal/profile'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-emerald-50"><User className="h-3.5 w-3.5" /> {t('bp.profile')}</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Category Navigation Strip */}
        <div className="border-t border-slate-100 bg-white">
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    navigate('/buyer-portal/products');
                  }}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs transition ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200'
                      : 'text-slate-600 hover:bg-slate-100 font-medium'
                  }`}
                >
                  <Package className="h-3.5 w-3.5" />
                  {t(cat.key)}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Outlet
          context={{
            activeBuyer,
            activeBuyerId,
            setActiveBuyerId,
            cart,
            cartCount,
            addToCart,
            updateCartQty,
            clearCart,
            wishlist,
            toggleWishlist,
            searchQuery,
            selectedCategory,
            setSelectedCategory,
          }}
        />
      </main>
    </div>
  );
}
