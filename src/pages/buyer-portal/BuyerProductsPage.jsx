import React, { useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ShoppingCart, ArrowLeft, Heart, BellRing, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import { getAvailableByProduct } from '../../services/inventoryService';
import { formatCurrency, formatNumber, generateSequentialCode, todayDate } from '../../utils/generators';
import { getProductImage } from '../../utils/productImages';

export default function BuyerProductsPage() {
  const { db, createItem, t } = useApp();
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeBuyer, addToCart, wishlist, toggleWishlist, searchQuery, selectedCategory } = useOutletContext();
  const [detailQty, setDetailQty] = useState(100);

  const allProducts = db.catalogue;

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
          quantity: Number(detailQty || 100),
          unit: p.unit,
          unitPrice: p.sellingPrice,
          gstPercent: p.gstPercent,
        },
      ],
      deliveryCharge: 0,
      grandTotal: Number(detailQty || 100) * p.sellingPrice,
      paymentType: 'Notify Me',
      deliveryAddress: activeBuyer.address,
      status: 'Stock Shortage Request',
      notes: `Buyer clicked Notify Me for out-of-stock item: ${p.name}`,
    });
    toast.success(`Restock alert sent to Agent for ${p.name}!`);
  };

  // Product Details View
  if (id) {
    const prod = allProducts.find((p) => p.id === id);
    if (!prod) {
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">Product not found.</p>
          <button onClick={() => navigate('/buyer-portal/products')} className="mt-3 text-xs font-bold text-emerald-700 hover:underline">
            ← Back to Products
          </button>
        </div>
      );
    }
    const avail = getAvailableByProduct(prod.coconutType, prod.grade);
    const isOut = avail <= 0;
    const isRequested = db.orders.some(
      (o) =>
        o.buyerId === activeBuyer?.id &&
        o.status === 'Stock Shortage Request' &&
        (o.items || []).some((i) => i.productName === prod.name)
    );
    const mrp = Math.round(prod.sellingPrice * 1.12);

    return (
      <div className="space-y-5">
        <button onClick={() => navigate('/buyer-portal/products')} className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Catalogue
        </button>

        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2">
          <div className="relative h-64 overflow-hidden rounded-2xl bg-slate-50">
            <img src={getProductImage(prod)} alt={prod.name} className={`h-full w-full object-cover ${isOut ? 'opacity-65 grayscale-[30%]' : ''}`} />
            <span className={`absolute left-4 top-4 rounded-full px-3 py-1 text-[11px] font-bold text-white shadow-sm ${isOut ? 'bg-slate-700' : 'bg-rose-600'}`}>
              {isOut ? 'Out of Stock' : t('bp.fpo_direct')}
            </span>
          </div>

          <div className="flex flex-col justify-between space-y-4">
            <div>
              <p className="text-xs font-bold text-emerald-700">{prod.coconutType} • {prod.grade}</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">{prod.name}</h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-500">{prod.description}</p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-extrabold text-slate-900">{formatCurrency(prod.sellingPrice)}</span>
                <span className="font-mono text-sm text-slate-400 line-through">{formatCurrency(mrp)}</span>
                <span className="text-xs text-slate-500">per {prod.unit} (GST {prod.gstPercent}%)</span>
              </div>
              <p className={`mt-2 text-xs font-semibold ${isOut ? 'text-rose-600' : 'text-emerald-700'}`}>
                Live Stock: <span className="font-mono">{formatNumber(avail)} {prod.unit}</span> {isOut ? '(Out of Stock)' : 'available'}
              </p>
            </div>

            <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
              <input
                type="number"
                min="1"
                value={detailQty}
                onChange={(e) => setDetailQty(e.target.value)}
                className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold"
              />
              {isOut ? (
                <button
                  onClick={() => handleNotifyMe(prod)}
                  disabled={isRequested}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold shadow-sm transition ${
                    isRequested ? 'bg-amber-50 border border-amber-300 text-amber-800' : 'bg-[#f59e0b] hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {isRequested ? <><CheckCircle2 className="h-4 w-4" /> Restock Requested</> : <><BellRing className="h-4 w-4" /> Notify Me When Available</>}
                </button>
              ) : (
                <button
                  onClick={() => {
                    addToCart(prod, detailQty);
                    toast.success(`Added ${detailQty} ${prod.unit} to cart!`);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition"
                >
                  <ShoppingCart className="h-4 w-4" /> {t('bp.add_to_cart')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Product Listing
  const filtered = allProducts.filter((p) => {
    if (selectedCategory !== 'All Farm Produce' && p.coconutType !== selectedCategory) return false;
    if (searchQuery.trim() && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{selectedCategory}</h1>
          <p className="text-xs text-slate-500">{filtered.length} product(s) in catalogue</p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No products match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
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
                  <img src={getProductImage(p)} alt={p.name} className={`h-full w-full object-cover ${isOut ? 'opacity-65 grayscale-[30%]' : ''}`} />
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
                      {p.grade} • {formatNumber(avail)} {p.unit} {isOut ? '(Out of Stock)' : 'left'}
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
                          isRequested
                            ? 'bg-amber-50 border border-amber-300 text-amber-800 cursor-default'
                            : 'bg-[#f59e0b] hover:bg-amber-400 text-slate-950'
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
  );
}
