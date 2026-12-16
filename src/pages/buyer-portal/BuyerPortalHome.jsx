import React, { useMemo } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, PackageCheck, AlertTriangle, Heart, Award, ShoppingCart, BellRing, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import { computeBuyerLedgers } from '../../services/ledgerService';
import { getAvailableByProduct } from '../../services/inventoryService';
import { formatCurrency, formatNumber, generateSequentialCode, todayDate } from '../../utils/generators';
import { getProductImage } from '../../utils/productImages';

export default function BuyerPortalHome() {
  const { db, createItem, t } = useApp();
  const { activeBuyer, addToCart, wishlist, toggleWishlist } = useOutletContext();
  const navigate = useNavigate();

  const buyerLedger = useMemo(() => {
    if (!activeBuyer) return null;
    return computeBuyerLedgers(db.buyers, db.salesInvoices, db.buyerPayments).find(
      (l) => l.buyer.id === activeBuyer.id
    );
  }, [db.buyers, db.salesInvoices, db.buyerPayments, activeBuyer]);

  const allProducts = db.catalogue;
  const publishedProducts = allProducts.filter((c) => c.published);
  const myOrders = activeBuyer ? db.orders.filter((o) => o.buyerId === activeBuyer.id) : [];

  const handleNotifyMe = (p) => {
    if (!activeBuyer) return toast.error('Select or register a buyer account first.');
    const already = db.orders.some(
      (o) =>
        o.buyerId === activeBuyer.id &&
        o.status === 'Stock Shortage Request' &&
        (o.items || []).some((i) => i.productName === p.name)
    );
    if (already) return toast.info(`You already requested a restock alert for ${p.name}.`);

    const orderId = generateSequentialCode('ORD', db.orders);
    createItem(STORAGE_KEYS.ORDERS, {
      id: orderId,
      buyerId: activeBuyer.id,
      orderDate: todayDate(),
      source: 'Buyer Portal (Notify Me)',
      items: [
        {
          productName: p.name,
          coconutType: p.coconutType,
          grade: p.grade,
          quantity: 100,
          unit: p.unit,
          unitPrice: p.sellingPrice,
          gstPercent: p.gstPercent,
        },
      ],
      deliveryCharge: 0,
      grandTotal: 100 * p.sellingPrice,
      paymentType: 'Notify Me',
      deliveryAddress: activeBuyer.address,
      status: 'Stock Shortage Request',
      notes: `Buyer clicked Notify Me for out-of-stock item: ${p.name}`,
    });
    toast.success(`Restock alert sent to Agent for ${p.name}!`);
  };

  if (!activeBuyer) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Welcome to Velaan Bay Marketplace</h2>
        <p className="text-sm text-slate-500">No buyer accounts are registered yet. Register a buyer profile to start ordering.</p>
        <button
          onClick={() => navigate('/buyer-portal/profile')}
          className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition"
        >
          Register Buyer Account
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner (bg-gradient-to-r from-[#05282d] to-emerald-900) */}
      <div className="rounded-2xl bg-gradient-to-r from-[#05282d] to-emerald-900 p-6 text-white shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-0.5 text-[11px] font-bold text-[#f59e0b]">
            <Award className="h-3 w-3" /> {activeBuyer.buyerType} Verified Buyer
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">{activeBuyer.businessName}</h1>
          <p className="mt-1 text-xs sm:text-sm text-emerald-100/90">
            Welcome, {activeBuyer.name} • Terms: <span className="font-mono">{activeBuyer.paymentTerms}</span>
          </p>
        </div>
        <button
          onClick={() => navigate('/buyer-portal/products')}
          className="inline-flex items-center gap-2 rounded-xl bg-[#f59e0b] hover:bg-amber-400 px-5 py-3 text-xs font-bold text-slate-950 shadow-sm transition"
        >
          {t('bp.shop_fresh')} <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {buyerLedger?.creditBlocked && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>Your account has reached its credit limit or has overdue invoices. Advance or COD payment applies.</span>
        </div>
      )}

      {/* Buyer KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t('bp.published_items')}</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">{publishedProducts.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t('bp.my_orders')}</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">{myOrders.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t('bp.credit_limit')}</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
            {activeBuyer.creditLimit > 0 ? formatCurrency(activeBuyer.creditLimit) : 'COD / Advance'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t('bp.outstanding_due')}</p>
          <p className="mt-1 font-mono text-2xl font-bold text-rose-600">{formatCurrency(buyerLedger?.outstanding || 0)}</p>
        </div>
      </div>

      {/* Featured Published Products */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">{t('bp.todays_stock')}</h2>
          <button onClick={() => navigate('/buyer-portal/products')} className="text-xs font-bold text-emerald-700 hover:underline">
            {t('bp.view_all')}
          </button>
        </div>

        {allProducts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            <PackageCheck className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            No products are available in the catalogue yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {allProducts.slice(0, 6).map((p) => {
              const avail = getAvailableByProduct(p.coconutType, p.grade);
              const isOut = avail <= 0;
              const isRequested = db.orders.some(
                (o) =>
                  o.buyerId === activeBuyer?.id &&
                  o.status === 'Stock Shortage Request' &&
                  (o.items || []).some((i) => i.productName === p.name)
              );
              const isWished = wishlist.includes(p.id);
              const mrp = Math.round(p.sellingPrice * 1.12);
              return (
                <div key={p.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div className="relative h-36 bg-slate-50 overflow-hidden">
                    <img
                      src={getProductImage(p)}
                      alt={p.name}
                      className={`h-full w-full object-cover ${isOut ? 'opacity-65 grayscale-[30%]' : ''}`}
                    />
                    <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm ${isOut ? 'bg-slate-700' : 'bg-rose-600'}`}>
                      {isOut ? 'Out of Stock' : t('bp.fpo_direct')}
                    </span>
                    <div className="absolute right-3 top-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleWishlist(p.id)}
                        className="rounded-full bg-white/90 p-1.5 shadow-sm hover:bg-white"
                      >
                        <Heart className={`h-3.5 w-3.5 ${isWished ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <p className={`text-[11px] font-semibold ${isOut ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {p.grade} • {isOut ? '0 ' + p.unit + ' (Out of Stock)' : `${formatNumber(avail)} ${p.unit} left`}
                      </p>
                      <h3
                        onClick={() => navigate(`/buyer-portal/products/${p.id}`)}
                        className="mt-0.5 cursor-pointer text-sm font-bold text-slate-900 hover:text-emerald-700"
                      >
                        {p.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2">{p.description}</p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div>
                        <span className="font-mono text-base font-extrabold text-slate-900">{formatCurrency(p.sellingPrice)}</span>
                        <span className="ml-1.5 font-mono text-xs text-slate-400 line-through">{formatCurrency(mrp)}</span>
                      </div>
                      {isOut ? (
                        <button
                          type="button"
                          onClick={() => handleNotifyMe(p)}
                          disabled={isRequested}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition ${
                            isRequested ? 'bg-amber-50 border border-amber-300 text-amber-800' : 'bg-[#f59e0b] hover:bg-amber-400 text-slate-950'
                          }`}
                        >
                          {isRequested ? <><CheckCircle2 className="h-3.5 w-3.5" /> Requested</> : <><BellRing className="h-3.5 w-3.5" /> Notify Me</>}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(p, 50);
                            toast.success(`Added 50 ${p.unit} to cart!`);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" /> {t('bp.add_to_cart')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
