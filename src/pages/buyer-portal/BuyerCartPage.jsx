import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { toast } from 'sonner';
import { Trash2, ShoppingBag, AlertTriangle, MapPin, Truck, Lock, CheckCircle2, Clock, ExternalLink, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import Modal from '../../components/ui/Modal';
import UpiQrCard from '../../components/ui/UpiQrCard';
import { getAvailableByProduct, reserveStockForOrder, releaseOrderReservation } from '../../services/inventoryService';
import { calcDeliveryChargeFromSlabs } from '../../utils/calculations';
import { computeBuyerLedgers } from '../../services/ledgerService';
import { formatCurrency, formatNumber, generateSequentialCode, todayDate } from '../../utils/generators';
import { getProductImage } from '../../utils/productImages';
import { getMapSearchUrl } from '../../utils/mapLink';

export default function BuyerCartPage() {
  const { db, createItem, editItem, refresh, t } = useApp();
  const { activeBuyer, cart, updateCartQty, clearCart } = useOutletContext();
  const navigate = useNavigate();
  const [paymentType, setPaymentType] = useState('Advance');
  const [deliveryMode, setDeliveryMode] = useState('standard');
  const [lockedOrder, setLockedOrder] = useState(null);
  const [utrInput, setUtrInput] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState(activeBuyer?.address || '');
  const [deliveryDigiPin, setDeliveryDigiPin] = useState(activeBuyer?.digiPin || '');
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    setDeliveryAddress(activeBuyer?.address || '');
    setDeliveryDigiPin(activeBuyer?.digiPin || '');
  }, [activeBuyer]);

  useEffect(() => {
    if (!lockedOrder?.paymentExpiresAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(lockedOrder.paymentExpiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0 && lockedOrder.paymentStatus === 'Pending Payment') {
        releaseOrderReservation(lockedOrder.id, '5-minute payment window expired');
        editItem(STORAGE_KEYS.ORDERS, lockedOrder.id, { status: 'Expired', paymentStatus: 'Expired' });
        refresh();
        toast.error(`5-minute payment timer expired for ${lockedOrder.id}. Reserved stock released.`);
        setLockedOrder(null);
      }
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [lockedOrder, editItem, refresh]);

  const buyerLedger = useMemo(() => {
    if (!activeBuyer) return null;
    return computeBuyerLedgers(db.buyers, db.salesInvoices, db.buyerPayments).find(
      (l) => l.buyer.id === activeBuyer.id
    );
  }, [db, activeBuyer]);

  const cartLines = cart
    .map((ci) => {
      const prod = db.catalogue.find((p) => p.id === ci.productId);
      if (!prod) return null;
      const avail = getAvailableByProduct(prod.coconutType, prod.grade);
      return { ...ci, prod, avail, lineSubtotal: ci.quantity * prod.sellingPrice };
    })
    .filter(Boolean);

  const totalWeight = cartLines.reduce((s, l) => s + Number(l.quantity || 0), 0);
  const subtotal = cartLines.reduce((s, l) => s + l.lineSubtotal, 0);
  const totalGst = cartLines.reduce(
    (s, l) => s + (db.traderProfile?.gstRegistered ? (l.lineSubtotal * Number(l.prod.gstPercent || 0)) / 100 : 0),
    0
  );
  const slabRes = calcDeliveryChargeFromSlabs(totalWeight, Number(activeBuyer?.distanceKm || 25), db.settings?.deliverySlabs || []);
  const baseDelivery = slabRes.matched ? slabRes.charge : 0;
  const deliveryCharge = deliveryMode === 'express' ? Math.round(baseDelivery * 1.25) : baseDelivery;
  const grandTotal = subtotal + totalGst + deliveryCharge;
  const hasShortage = cartLines.some((l) => l.quantity > l.avail);

  const handleCheckout = () => {
    if (!activeBuyer) return toast.error('Please register or select a buyer account first.');
    if (cartLines.length === 0) return toast.error('Your cart is empty.');

    const orderId = generateSequentialCode('ORD', db.orders);
    const orderItems = cartLines.map((l) => ({
      productName: l.prod.name,
      coconutType: l.prod.coconutType,
      grade: l.prod.grade,
      quantity: l.quantity,
      unit: l.prod.unit,
      unitPrice: l.prod.sellingPrice,
      gstPercent: l.prod.gstPercent,
    }));

    if (hasShortage) {
      createItem(STORAGE_KEYS.ORDERS, {
        id: orderId,
        buyerId: activeBuyer.id,
        orderDate: todayDate(),
        source: 'Buyer Portal',
        items: orderItems,
        deliveryCharge,
        grandTotal,
        paymentType,
        deliveryAddress: activeBuyer.address,
        status: 'Stock Shortage Request',
        notes: 'Submitted from Buyer Portal Checkout with shortage',
      });
      clearCart();
      toast.info(`Order ${orderId} submitted as Stock Shortage Request.`);
      navigate('/buyer-portal/orders');
      return;
    }

    if (paymentType === 'Credit') {
      if (Number(activeBuyer.creditLimit || 0) <= 0) {
        return toast.error('Your account has no credit limit. Choose Advance or Cash on Delivery.');
      }
      if (buyerLedger?.creditBlocked || (buyerLedger?.outstanding || 0) + grandTotal > activeBuyer.creditLimit) {
        return toast.error('Credit limit exceeded or overdue invoice exists. Choose Advance or Cash on Delivery.');
      }
    }

    const res = reserveStockForOrder({
      orderId,
      buyerId: activeBuyer.id,
      items: orderItems,
      expiryHours: db.settings?.reservationExpiryHours || 24,
    });
    if (!res.ok) return toast.error(res.error);

    const paymentExpiresAt = paymentType === 'Advance' ? new Date(Date.now() + 5 * 60 * 1000).toISOString() : null;

    const created = createItem(STORAGE_KEYS.ORDERS, {
      id: orderId,
      buyerId: activeBuyer.id,
      orderDate: todayDate(),
      source: 'Buyer Portal',
      items: orderItems,
      deliveryCharge,
      grandTotal,
      paymentType,
      paymentStatus: paymentType === 'Advance' ? 'Pending Payment' : paymentType,
      paymentVerified: false,
      paymentExpiresAt,
      upiReference: '',
      stockLocked: true,
      deliveryAddress: deliveryAddress || activeBuyer.address,
      deliveryDigiPin: deliveryDigiPin || activeBuyer.digiPin,
      status: 'Reserved',
      invoiceId: null,
    });

    clearCart();
    refresh();
    toast.success(`Order ${orderId} locked for 5 minutes! Complete UPI payment.`);
    if (paymentType === 'Advance') {
      setLockedOrder(created);
    } else {
      navigate('/buyer-portal/orders');
    }
  };

  const handleCancelLockedOrder = () => {
    if (!lockedOrder) return;
    releaseOrderReservation(lockedOrder.id, 'Cancelled by buyer during payment');
    editItem(STORAGE_KEYS.ORDERS, lockedOrder.id, { status: 'Cancelled', paymentStatus: 'Cancelled' });
    refresh();
    toast.info(`Order ${lockedOrder.id} cancelled and stock released.`);
    setLockedOrder(null);
    navigate('/buyer-portal/orders');
  };

  const handleProofUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 600 * 1024) {
      toast.warning('Large image selected; keep screenshots compact for browser LocalStorage.');
    }
    const reader = new FileReader();
    reader.onload = () => setProofUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmitUtr = (e) => {
    e.preventDefault();
    if (!utrInput.trim()) return toast.error('Please enter your UPI Transaction / UTR Reference.');
    if (!proofUrl) return toast.error('Please upload your payment screenshot.');
    editItem(STORAGE_KEYS.ORDERS, lockedOrder.id, {
      upiReference: utrInput.trim(),
      paymentProofUrl: proofUrl,
      paymentStatus: 'Pending Verification',
      paidAt: new Date().toISOString(),
    });
    toast.success(`Payment proof & UTR submitted for ${lockedOrder.id}! Awaiting Agent verification.`);
    setLockedOrder(null);
    setUtrInput('');
    setProofUrl('');
    navigate('/buyer-portal/orders');
  };

  if (cartLines.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm space-y-3">
        <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="text-base font-bold text-slate-900">Your Buyer Cart is Empty</h2>
        <p className="text-xs text-slate-500">Browse farm-direct coconuts and copra to start an order.</p>
        <button onClick={() => navigate('/buyer-portal/products')} className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-bold text-white">
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Left Column: Cart Items, Saved Address Card & Delivery Mode */}
      <div className="lg:col-span-2 space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-900">1. Order Items ({cartLines.length})</h2>
          <div className="divide-y divide-slate-100">
            {cartLines.map((l) => (
              <div key={l.productId} className="flex flex-wrap items-center justify-between gap-4 py-3">
                <div className="flex items-center gap-3">
                  <img src={getProductImage(l.prod)} alt={l.prod.name} className="h-12 w-16 rounded-xl border border-slate-200 object-cover shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{l.prod.name}</p>
                    <p className="text-xs text-slate-500 font-mono">
                      {formatCurrency(l.prod.sellingPrice)}/{l.prod.unit} • Available: {formatNumber(l.avail)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    value={l.quantity}
                    onChange={(e) => updateCartQty(l.productId, e.target.value)}
                    className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-bold"
                  />
                  <span className="w-24 text-right font-mono text-sm font-bold text-emerald-700">{formatCurrency(l.lineSubtotal)}</span>
                  <button onClick={() => updateCartQty(l.productId, 0)} className="rounded-lg bg-rose-50 p-1.5 text-rose-700 border border-rose-200 hover:bg-rose-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Saved Address & DigiPin Card */}
        {activeBuyer && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">2. Delivery Address & DIGIPIN</h2>
              <a
                href={getMapSearchUrl(deliveryAddress, deliveryDigiPin)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
              >
                <MapPin className="h-3.5 w-3.5" /> Open Map <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border-2 border-emerald-600 bg-emerald-50/40 p-4 text-xs">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Delivery Address</label>
                <input
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">DIGIPIN</label>
                <input
                  value={deliveryDigiPin}
                  onChange={(e) => setDeliveryDigiPin(e.target.value)}
                  placeholder="4P8-M10-1001"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* Delivery Mode Cards */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-900">3. Delivery Mode</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { id: 'standard', title: 'Standard Slab Transport', desc: slabRes.matched ? slabRes.slab.name : 'Standard trader freight', price: baseDelivery },
              { id: 'express', title: 'Priority Dispatch', desc: 'Same-day dedicated vehicle', price: Math.round(baseDelivery * 1.25) },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDeliveryMode(m.id)}
                className={`rounded-xl p-4 text-left transition ${
                  deliveryMode === m.id
                    ? 'border-2 border-emerald-600 bg-emerald-50/50'
                    : 'border border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900"><Truck className="h-4 w-4 text-emerald-700" /> {m.title}</span>
                  <span className="font-mono text-xs font-bold text-emerald-700">{formatCurrency(m.price)}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{m.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Sticky Order Summary */}
      <div className="sticky top-24 h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900">{t('bp.order_summary')}</h2>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">{t('bp.payment_method')}</label>
          <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm">
            <option value="Credit">Credit</option>
            <option value="Advance">Advance</option>
            <option value="Cash on Delivery">Cash on Delivery</option>
          </select>
        </div>

        {hasShortage && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Exceeds live stock. Checkout will submit a Stock Shortage Request.</span>
          </div>
        )}

        <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
          <div className="flex justify-between"><span className="text-slate-500">{t('bp.subtotal')}</span><span className="font-mono font-semibold">{formatCurrency(subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">{t('bp.delivery_fee')}</span><span className="font-mono font-semibold">{formatCurrency(deliveryCharge)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">{t('bp.gst')}</span><span className="font-mono font-semibold">{formatCurrency(totalGst)}</span></div>
          <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
            <span>{t('bp.grand_total')}</span>
            <span className="font-mono text-emerald-700">{formatCurrency(grandTotal)}</span>
          </div>
        </div>

        <button
          onClick={handleCheckout}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 py-3 text-xs font-bold text-white shadow-sm transition"
        >
          <Lock className="h-3.5 w-3.5" />
          {hasShortage ? 'Submit Shortage Request' : t('bp.proceed_payment')}
        </button>

        {paymentType === 'Advance' && !hasShortage && (
          <UpiQrCard
            upiId={db.traderProfile?.upiId}
            payeeName={db.traderProfile?.businessName}
            amount={grandTotal}
            orderId="NEW"
          />
        )}
      </div>

      {/* Order Locked + UPI QR Payment Modal */}
      <Modal
        open={!!lockedOrder}
        onClose={() => {
          setLockedOrder(null);
          navigate('/buyer-portal/orders');
        }}
        title={`Order Locked (${lockedOrder?.id || ''}) — Complete UPI Payment`}
        subtitle="Your stock is reserved. Scan the QR code or pay via UPI ID, then submit your UTR for Agent verification."
        size="md"
      >
        {lockedOrder && (
          <form onSubmit={handleSubmitUtr} className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-amber-900">
                <Clock className="h-4 w-4 text-amber-700" /> 5-Min Stock Lock Timer
              </span>
              <span className="font-mono text-sm font-extrabold text-amber-900">
                {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:{String(secondsLeft % 60).padStart(2, '0')}
              </span>
            </div>
            <UpiQrCard
              upiId={db.traderProfile?.upiId}
              payeeName={db.traderProfile?.businessName}
              amount={lockedOrder.grandTotal}
              orderId={lockedOrder.id}
            />
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                UPI Transaction / UTR Reference Number *
              </label>
              <input
                required
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
                placeholder="e.g. 435128901234"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Upload Payment Screenshot *
              </label>
              <input
                type="file"
                accept="image/*"
                required
                onChange={handleProofUpload}
                className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-emerald-800 hover:file:bg-emerald-100"
              />
              {proofUrl && (
                <img src={proofUrl} alt="Payment Screenshot" className="mt-2 h-28 rounded-xl border border-slate-200 object-contain bg-slate-50 p-1" />
              )}
            </div>
            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={handleCancelLockedOrder}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-3.5 w-3.5" /> Cancel Order
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLockedOrder(null);
                    navigate('/buyer-portal/orders');
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Save Draft (Pay Later)
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-bold text-white"
                >
                  <CheckCircle2 className="h-4 w-4" /> Submit Payment Proof
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
