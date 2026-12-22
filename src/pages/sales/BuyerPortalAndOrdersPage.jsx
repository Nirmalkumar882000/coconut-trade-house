import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ShoppingCart, FilePlus, AlertTriangle, Trash2, ArrowRight, CheckCircle2, Eye, MapPin, ExternalLink, PackagePlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import UpiQrCard from '../../components/ui/UpiQrCard';
import { getAvailableByProduct, reserveStockForOrder, deductStockForSale } from '../../services/inventoryService';
import { calcDeliveryChargeFromSlabs, calcSalesInvoiceTotals } from '../../utils/calculations';
import { computeBuyerLedgers } from '../../services/ledgerService';
import { generateSequentialCode, formatCurrency, formatDate, formatNumber, todayDate } from '../../utils/generators';
import { getMapSearchUrl } from '../../utils/mapLink';

export default function BuyerPortalAndOrdersPage({ initialTab = 'portal' }) {
  const { db, createItem, editItem, removeItem, refresh } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState(initialTab);
  const [viewOrder, setViewOrder] = useState(null);
  const [verifyOrder, setVerifyOrder] = useState(null);
  const [restockOrder, setRestockOrder] = useState(null);
  const [restockQty, setRestockQty] = useState(500);
  const [restockCost, setRestockCost] = useState(15000);
  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState(null);
  const [buyerId, setBuyerId] = useState(db.buyers[0]?.id || '');
  const [prodId, setProdId] = useState(db.catalogue.find((c) => c.published)?.id || '');
  const [qty, setQty] = useState(200);
  const [paymentType, setPaymentType] = useState('Credit');
  const [manualDelivery, setManualDelivery] = useState(0);

  const buyerLedgers = useMemo(
    () => computeBuyerLedgers(db.buyers, db.salesInvoices, db.buyerPayments),
    [db.buyers, db.salesInvoices, db.buyerPayments]
  );

  const selectedBuyer = db.buyers.find((b) => b.id === buyerId);
  const selectedBuyerLedger = buyerLedgers.find((l) => l.buyer.id === buyerId);
  const selectedProd = db.catalogue.find((c) => c.id === prodId);
  const availQty = selectedProd ? getAvailableByProduct(selectedProd.coconutType, selectedProd.grade) : 0;

  const slabResult = useMemo(() => {
    const w = Number(qty || 0);
    const d = Number(selectedBuyer?.distanceKm || 25);
    return calcDeliveryChargeFromSlabs(w, d, db.settings?.deliverySlabs || []);
  }, [qty, selectedBuyer, db.settings]);

  const deliveryCharge = slabResult.matched ? slabResult.charge : Number(manualDelivery || 0);
  const isShortage = Number(qty || 0) > availQty;

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    if (!selectedBuyer || !selectedProd) return;
    const nQty = Number(qty || 0);
    if (nQty <= 0) return toast.error('Quantity must be greater than 0.');

    const orderId = generateSequentialCode('ORD', db.orders);

    // Stock shortage request (F22 Decision 2)
    if (isShortage) {
      createItem(STORAGE_KEYS.ORDERS, {
        id: orderId,
        buyerId: selectedBuyer.id,
        orderDate: todayDate(),
        source: 'Buyer Portal',
        items: [{ productName: selectedProd.name, coconutType: selectedProd.coconutType, grade: selectedProd.grade, quantity: nQty, unit: selectedProd.unit, unitPrice: selectedProd.sellingPrice, gstPercent: selectedProd.gstPercent }],
        deliveryCharge,
        grandTotal: nQty * selectedProd.sellingPrice + deliveryCharge,
        paymentType,
        deliveryAddress: selectedBuyer.address,
        status: 'Stock Shortage Request',
        notes: `Requested ${nQty}, only ${availQty} available.`,
      });
      toast.info(`Order ${orderId} logged as Stock Shortage Request for trader follow-up.`);
      setTab('orders');
      return;
    }

    // Credit limit validation (F22 Decision 3)
    const estTotal = nQty * selectedProd.sellingPrice + deliveryCharge;
    if (paymentType === 'Credit') {
      if (Number(selectedBuyer.creditLimit || 0) <= 0) {
        toast.error('This buyer has no credit limit. Choose Advance or Cash on Delivery.');
        return;
      }
      if (selectedBuyerLedger?.creditBlocked || (selectedBuyerLedger?.outstanding || 0) + estTotal > selectedBuyer.creditLimit) {
        toast.error('Credit limit reached or buyer overdue! Switch to Advance or Cash on Delivery (F22).');
        return;
      }
    }

    const res = reserveStockForOrder({
      orderId,
      buyerId: selectedBuyer.id,
      items: [{ productName: selectedProd.name, coconutType: selectedProd.coconutType, grade: selectedProd.grade, quantity: nQty }],
      expiryHours: db.settings?.reservationExpiryHours || 24,
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    createItem(STORAGE_KEYS.ORDERS, {
      id: orderId,
      buyerId: selectedBuyer.id,
      orderDate: todayDate(),
      source: 'Buyer Portal',
      items: [{ productName: selectedProd.name, coconutType: selectedProd.coconutType, grade: selectedProd.grade, quantity: nQty, unit: selectedProd.unit, unitPrice: selectedProd.sellingPrice, gstPercent: selectedProd.gstPercent }],
      deliveryCharge,
      grandTotal: estTotal,
      paymentType,
      deliveryAddress: selectedBuyer.address,
      status: 'Reserved',
      invoiceId: null,
    });

    refresh();
    toast.success(`Order ${orderId} placed & stock reserved synchronously!`);
    setTab('orders');
  };

  const handleConvertToInvoice = (order, markUpiPaid = false) => {
    const invId = generateSequentialCode('INV', db.salesInvoices);
    const invTotals = calcSalesInvoiceTotals(order.items, order.deliveryCharge, 0, db.traderProfile?.gstRegistered);

    const res = deductStockForSale({ invoiceId: invId, orderId: order.id, items: order.items });
    if (!res.ok) return toast.error(res.error);

    const dueDays = order.paymentType === 'Credit' ? Number(db.buyers.find((b) => b.id === order.buyerId)?.creditDays || 15) : 0;
    const dueDate = new Date(Date.now() + dueDays * 86400000).toISOString().split('T')[0];

    createItem(STORAGE_KEYS.SALES_INVOICES, {
      id: invId,
      orderId: order.id,
      buyerId: order.buyerId,
      date: todayDate(),
      dueDate,
      items: invTotals.items,
      subtotal: invTotals.subtotal,
      totalGst: invTotals.totalGst,
      deliveryCharge: invTotals.deliveryCharge,
      discount: 0,
      grandTotal: invTotals.grandTotal,
      amountPaid: markUpiPaid ? invTotals.grandTotal : 0,
      paymentTerms: order.paymentType,
      paymentStatus: markUpiPaid ? 'Paid' : 'Buyer Outstanding',
      deliveryStatus: 'Ready to Dispatch',
    });

    if (markUpiPaid) {
      createItem(STORAGE_KEYS.BUYER_PAYMENTS, {
        id: generateSequentialCode('BPAY', db.buyerPayments),
        buyerId: order.buyerId,
        invoiceIds: [invId],
        date: todayDate(),
        amount: invTotals.grandTotal,
        mode: 'UPI',
        reference: order.upiReference || `UPI-${order.id}`,
        notes: `Verified UPI payment for ${order.id}`,
      });
      const b = db.buyers.find((x) => x.id === order.buyerId);
      createItem(STORAGE_KEYS.MESSAGE_HISTORY, {
        id: generateSequentialCode('MSG', db.messageHistory),
        date: new Date().toISOString(),
        channel: 'WhatsApp',
        recipientType: 'Buyer',
        recipientId: order.buyerId,
        recipientName: b?.businessName || order.buyerId,
        content: `Payment of ${formatCurrency(invTotals.grandTotal)} verified for Order ${order.id}. Invoice ${invId} generated & ready for dispatch.`,
        status: 'Logged (Local Demo)',
      });
    }

    const veh = db.vehicles[0];
    createItem(STORAGE_KEYS.DELIVERIES, {
      id: generateSequentialCode('DEL', db.deliveries),
      orderId: order.id,
      invoiceId: invId,
      buyerId: order.buyerId,
      vehicleId: veh?.id || '',
      driverName: veh?.driverName || '',
      dispatchDate: todayDate(),
      deliveryDate: null,
      status: 'Ready to Dispatch',
      paymentMode: order.paymentType,
      codCollected: 0,
      deliveredQty: invTotals.totalQty,
      signatureDataUrl: '',
      photoDataUrl: '',
      notes: 'Ready for dispatch from Buyer Portal order',
    });

    editItem(STORAGE_KEYS.ORDERS, order.id, {
      status: 'Invoiced',
      invoiceId: invId,
      ...(markUpiPaid ? { paymentVerified: true, paymentStatus: 'Verified' } : {}),
    });
    refresh();
    toast.success(
      markUpiPaid
        ? `Payment verified! Invoice ${invId} & Delivery Order ready for dispatch.`
        : `Invoice ${invId} & Delivery Order created!`
    );
  };

  const handleRetryReserve = (order) => {
    const res = reserveStockForOrder({
      orderId: order.id,
      buyerId: order.buyerId,
      items: order.items,
      expiryHours: db.settings?.reservationExpiryHours || 24,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    editItem(STORAGE_KEYS.ORDERS, order.id, { status: 'Reserved' });
    refresh();
    toast.success(`Order ${order.id} stock reserved!`);
  };

  const handleOpenRestock = (order) => {
    const firstItem = order.items?.[0] || {};
    const defaultQty = Number(firstItem.quantity || 500);
    const defaultPrice = Number(firstItem.unitPrice || 30);
    setRestockOrder(order);
    setRestockQty(defaultQty);
    setRestockCost(Math.round(defaultQty * defaultPrice * 0.8));
  };

  const handleConfirmRestock = (e) => {
    e.preventDefault();
    if (!restockOrder) return;
    const item = restockOrder.items?.[0];
    if (!item) return;
    const addQty = Number(restockQty || 0);
    const addCost = Number(restockCost || 0);
    if (addQty <= 0) {
      toast.error('Enter a valid restock quantity greater than 0.');
      return;
    }

    const stockId = generateSequentialCode('STK', db.inventory);
    createItem(STORAGE_KEYS.INVENTORY, {
      id: stockId,
      item: item.coconutType,
      category: item.coconutType,
      grade: item.grade,
      quantity: addQty,
      weightKg: item.unit === 'KG' ? addQty : 0,
      unit: item.unit || 'KG',
      purchaseDate: todayDate(),
      farmOwnerId: '',
      purchaseBillId: '',
      purchaseCost: addCost,
      transportCharge: 0,
      labourCharge: 0,
      makamai: 0,
      otherCharges: 0,
      totalCost: addCost,
      receivedQty: addQty,
      reservedQty: 0,
      soldQty: 0,
      adjustedQty: 0,
      availableQty: addQty,
      status: 'Published',
    });

    createItem(STORAGE_KEYS.STOCK_MOVEMENTS, {
      id: generateSequentialCode('MOV', db.stockMovements),
      date: todayDate(),
      type: 'Stock In',
      stockId,
      category: item.coconutType,
      grade: item.grade,
      qty: addQty,
      quantity: addQty,
      unit: item.unit || 'KG',
      reference: restockOrder.id,
      notes: `Restocked from Buyer Notify-Me request (${item.productName})`,
    });

    const catItem = db.catalogue.find(
      (c) => c.name === item.productName || (c.coconutType === item.coconutType && c.grade === item.grade)
    );
    if (catItem && !catItem.published) {
      editItem(STORAGE_KEYS.CATALOGUE, catItem.id, { published: true });
    }

    editItem(STORAGE_KEYS.ORDERS, restockOrder.id, {
      status: 'Restocked & Notified',
      restockedAt: new Date().toISOString(),
    });

    const buyer = db.buyers.find((b) => b.id === restockOrder.buyerId);
    createItem(STORAGE_KEYS.MESSAGE_HISTORY, {
      id: generateSequentialCode('MSG', db.messageHistory),
      date: new Date().toISOString(),
      channel: 'WhatsApp',
      recipientType: 'Buyer',
      recipientId: restockOrder.buyerId,
      recipientName: buyer?.businessName || restockOrder.buyerId,
      content: `Good news! ${item.productName} (${item.grade}) is back in stock (${formatNumber(addQty)} ${item.unit || ''}). Visit the Buyer Portal to place your order.`,
      status: 'Logged (Local Demo)',
    });

    refresh();
    toast.success(`Restocked ${formatNumber(addQty)} ${item.unit || ''} & notified ${buyer?.businessName || 'Buyer'}!`);
    setRestockOrder(null);
  };

  const getBuyerName = (id) => db.buyers.find((b) => b.id === id)?.businessName || id;

  const orderColumns = [
    { key: 'id', label: 'Order ID', render: (r) => <span className="font-mono font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'orderDate', label: 'Date', render: (r) => formatDate(r.orderDate) },
    {
      key: 'buyerId',
      label: 'Buyer',
      render: (r) => {
        const b = db.buyers.find((x) => x.id === r.buyerId);
        return (
          <div>
            <p className="font-semibold text-slate-800">{b?.businessName || r.buyerId}</p>
            <p className="text-[11px] text-slate-500">{b?.mobile || ''}</p>
          </div>
        );
      },
    },
    {
      key: 'items',
      label: 'Items Ordered',
      sortable: false,
      render: (r) => (
        <div className="max-w-[200px] truncate text-xs text-slate-700" title={(r.items || []).map((i) => `${i.productName} (${i.quantity} ${i.unit || ''})`).join(', ')}>
          {(r.items || []).map((i) => `${i.productName} × ${i.quantity}`).join(', ')}
        </div>
      ),
    },
    {
      key: 'source',
      label: 'Source',
      render: (r) => (
        <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${r.source === 'Buyer Portal' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-700'}`}>
          {r.source}
        </span>
      ),
    },
    { key: 'grandTotal', label: 'Total', align: 'right', render: (r) => <span className="font-mono font-semibold">{formatCurrency(r.grandTotal)}</span> },
    { key: 'paymentStatus', label: 'Payment', render: (r) => <StatusBadge status={r.paymentStatus || r.paymentType} /> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end items-center gap-1">
          {r.status === 'Stock Shortage Request' && (
            <>
              <button onClick={() => handleOpenRestock(r)} className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-800">
                <PackagePlus className="h-3.5 w-3.5" /> Restock & Notify
              </button>
              <button onClick={() => handleRetryReserve(r)} className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2 py-1 text-xs font-medium text-white hover:bg-amber-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Reserve
              </button>
            </>
          )}
          {r.status === 'Reserved' && r.paymentStatus === 'Pending Verification' && (
            <button onClick={() => setVerifyOrder(r)} className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" /> Verify Amount
            </button>
          )}
          {r.status === 'Reserved' && r.paymentStatus !== 'Pending Verification' && (
            <button onClick={() => handleConvertToInvoice(r, false)} className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-800">
              <FilePlus className="h-3.5 w-3.5" /> Invoice
            </button>
          )}
          {r.status === 'Invoiced' && (
            <button onClick={() => navigate('/sales?tab=delivery')} className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-1 text-xs font-medium text-white hover:bg-sky-700">
              Dispatch / POD <ArrowRight className="h-3 w-3" />
            </button>
          )}
          <button onClick={() => setViewOrder(r)} title="View Order & QR Details" className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700">
            <Eye className="h-4 w-4" />
          </button>
          <button onClick={() => setConfirmDeleteOrder(r)} title="Delete Order" className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buyer Portal Simulation & Orders (F22–F23)"
        description="Simulate buyer ordering with synchronous stock reservation, credit limit checks, and delivery slab calculation."
        breadcrumbs={[{ label: 'Sales Management' }, { label: 'Buyer Orders & Portal' }]}
      />

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button onClick={() => setTab('portal')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === 'portal' ? 'bg-[#176B45] text-white' : 'bg-white text-[#64748B]'}`}>
          Buyer Portal Storefront
        </button>
        <button onClick={() => setTab('orders')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === 'orders' ? 'bg-[#176B45] text-white' : 'bg-white text-[#64748B]'}`}>
          Buyer Orders ({db.orders.length})
        </button>
      </div>

      {tab === 'portal' ? (
        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-[#1E293B]">Place Order as Registered Buyer</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Select Buyer</label>
                <select value={buyerId} onChange={(e) => setBuyerId(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  {db.buyers.map((b) => <option key={b.id} value={b.id}>{b.businessName} ({b.buyerType})</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Published Product (F20)</label>
                <select value={prodId} onChange={(e) => setProdId(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  {db.catalogue.filter((c) => c.published).map((p) => (
                    <option key={p.id} value={p.id}>{p.name} — {formatCurrency(p.sellingPrice)}/{p.unit}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Quantity ({selectedProd?.unit}) — Available: {formatNumber(availQty)}</label>
                <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Payment Type</label>
                <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option value="Credit">Credit</option>
                  <option value="Advance">Advance</option>
                  <option value="Cash on Delivery">Cash on Delivery</option>
                </select>
              </div>
            </div>

            {selectedBuyerLedger?.creditBlocked && (
              <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Buyer is over credit limit or has overdue invoices. Credit orders are blocked; choose Advance or Cash on Delivery.</span>
              </div>
            )}

            {isShortage && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Requested quantity exceeds available stock ({availQty}). Submitting will create a Stock Shortage Request.</span>
              </div>
            )}

            {!slabResult.matched && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Manual Delivery Charge (Outside Demo Slab) (₹)</label>
                <input type="number" value={manualDelivery} onChange={(e) => setManualDelivery(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-[#1E293B]">Order & Delivery Summary (F23)</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-[#64748B]">Buyer Distance</span><span className="font-medium">{selectedBuyer?.distanceKm || 0} km</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Delivery Slab</span><span className="font-medium">{slabResult.matched ? slabResult.slab.name : 'Manual Entry'}</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Item Subtotal</span><span className="font-medium">{formatCurrency(Number(qty || 0) * (selectedProd?.sellingPrice || 0))}</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Delivery Charge</span><span className="font-medium">{formatCurrency(deliveryCharge)}</span></div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-[#176B45]">
                <span>Order Total</span>
                <span>{formatCurrency(Number(qty || 0) * (selectedProd?.sellingPrice || 0) + deliveryCharge)}</span>
              </div>
            </div>
            <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#176B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#125537]">
              <ShoppingCart className="h-4 w-4" /> {isShortage ? 'Submit Shortage Request' : 'Reserve Stock & Place Order'}
            </button>
          </div>
        </form>
      ) : (
        <DataTable
          columns={orderColumns}
          data={db.orders}
          searchPlaceholder="Search order ID, status, source..."
          searchKeys={['id', 'status', 'source', 'paymentType']}
          filters={[
            { key: 'source', label: 'Source', options: ['Buyer Portal', 'Direct Sale'] },
            { key: 'status', label: 'Status', options: ['Reserved', 'Stock Shortage Request', 'Invoiced', 'Delivered'] },
          ]}
        />
      )}

      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title={`Order Details — ${viewOrder?.id || ''}`} size="lg">
        {viewOrder && (() => {
          const b = db.buyers.find((x) => x.id === viewOrder.buyerId);
          return (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{b?.businessName || viewOrder.buyerId}</p>
                  <p className="text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span>{b?.name} • {b?.mobile} • {viewOrder.deliveryAddress}</span>
                    {(viewOrder.deliveryDigiPin || b?.digiPin) && (
                      <a href={getMapSearchUrl(viewOrder.deliveryAddress, viewOrder.deliveryDigiPin || b?.digiPin)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-mono font-semibold text-emerald-700 hover:underline">
                        <MapPin className="h-3.5 w-3.5" /> {viewOrder.deliveryDigiPin || b?.digiPin} <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={viewOrder.status} />
                </div>
              </div>
              <table className="w-full border border-slate-200 text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                  <tr><th className="p-2.5">Product</th><th className="p-2.5">Grade</th><th className="p-2.5 text-right">Qty</th><th className="p-2.5 text-right">Rate</th><th className="p-2.5 text-right">Total</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(viewOrder.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2.5 font-semibold">{it.productName}</td>
                      <td className="p-2.5">{it.grade}</td>
                      <td className="p-2.5 text-right font-mono">{formatNumber(it.quantity)} {it.unit || ''}</td>
                      <td className="p-2.5 text-right font-mono">{formatCurrency(it.unitPrice)}</td>
                      <td className="p-2.5 text-right font-mono font-bold">{formatCurrency(it.quantity * it.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <UpiQrCard
                upiId={db.traderProfile?.upiId}
                payeeName={db.traderProfile?.businessName}
                amount={viewOrder.grandTotal}
                orderId={viewOrder.id}
                verified={Boolean(viewOrder.paymentVerified)}
                utr={viewOrder.upiReference}
              />

              {viewOrder.paymentProofUrl && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-1.5 font-semibold text-slate-700">Buyer Uploaded Payment Screenshot</p>
                  <img src={viewOrder.paymentProofUrl} alt="Buyer Payment Proof" className="max-h-48 rounded-lg border border-slate-200 bg-white object-contain" />
                </div>
              )}

              <div className="flex flex-wrap justify-between items-center border-t border-slate-100 pt-3 gap-2">
                <span className="text-slate-500">Source: <span className="font-semibold text-slate-800">{viewOrder.source}</span> • Terms: <span className="font-semibold text-slate-800">{viewOrder.paymentType}</span></span>
                <div className="flex items-center gap-3">
                  {viewOrder.status === 'Reserved' && !viewOrder.paymentVerified && viewOrder.paymentStatus === 'Pending Verification' && (
                    <button
                      onClick={() => {
                        setViewOrder(null);
                        setVerifyOrder(viewOrder);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Verify Amount & Invoice
                    </button>
                  )}
                  <div className="text-right">
                    <p className="text-slate-500">Delivery: {formatCurrency(viewOrder.deliveryCharge)}</p>
                    <p className="text-sm font-extrabold text-emerald-700">Total: {formatCurrency(viewOrder.grandTotal)}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      <Modal
        open={!!verifyOrder}
        onClose={() => setVerifyOrder(null)}
        title={`Verify Payment — ${verifyOrder?.id || ''}`}
        subtitle="Inspect the buyer's UTR & payment screenshot before approving invoice & dispatch."
        size="md"
      >
        {verifyOrder && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-slate-50 p-3 space-y-1">
              <p className="font-bold text-slate-900">{getBuyerName(verifyOrder.buyerId)}</p>
              <p className="text-slate-600">Payable Amount: <span className="font-mono font-bold text-emerald-700">{formatCurrency(verifyOrder.grandTotal)}</span></p>
              <p className="text-slate-600">Submitted UTR: <span className="font-mono font-bold">{verifyOrder.upiReference || 'N/A'}</span></p>
            </div>
            {verifyOrder.paymentProofUrl ? (
              <div>
                <p className="mb-1 font-semibold text-slate-700">Payment Screenshot</p>
                <img src={verifyOrder.paymentProofUrl} alt="Payment Proof" className="max-h-56 w-full rounded-xl border border-slate-200 bg-slate-50 object-contain" />
              </div>
            ) : (
              <p className="rounded-lg bg-amber-50 p-2.5 text-amber-800">No screenshot uploaded by buyer.</p>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  editItem(STORAGE_KEYS.ORDERS, verifyOrder.id, { paymentStatus: 'Pending Payment', paymentVerified: false });
                  toast.info(`Payment rejected for ${verifyOrder.id}; buyer can re-upload proof.`);
                  setVerifyOrder(null);
                }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Reject Proof
              </button>
              <button
                type="button"
                onClick={() => {
                  handleConvertToInvoice(verifyOrder, true);
                  setVerifyOrder(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-4 w-4" /> Verify Amount & Generate Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        open={!!restockOrder}
        onClose={() => setRestockOrder(null)}
        title={`Restock & Notify Buyer — ${restockOrder?.id || ''}`}
        subtitle="Add inventory for this out-of-stock request and alert the buyer in the Buyer Portal."
        size="md"
      >
        {restockOrder && (() => {
          const item = restockOrder.items?.[0] || {};
          return (
            <form onSubmit={handleConfirmRestock} className="space-y-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                <p className="font-bold text-slate-900">{getBuyerName(restockOrder.buyerId)}</p>
                <p className="text-slate-600">
                  Requested Product: <span className="font-semibold text-emerald-700">{item.productName} ({item.coconutType} • {item.grade})</span>
                </p>
                <p className="text-slate-500">Buyer requested alert for ~{formatNumber(item.quantity || 0)} {item.unit || ''}</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Restock Quantity ({item.unit || 'KG'}) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={restockQty}
                    onChange={(e) => setRestockQty(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Purchase Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={restockCost}
                    onChange={(e) => setRestockCost(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setRestockOrder(null)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-sm"
                >
                  <PackagePlus className="h-4 w-4" /> Add Stock & Notify Buyer
                </button>
              </div>
            </form>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={!!confirmDeleteOrder}
        onClose={() => setConfirmDeleteOrder(null)}
        title="Delete Order"
        message={`Delete buyer order ${confirmDeleteOrder?.id}?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.ORDERS, confirmDeleteOrder.id);
          toast.success(`Order ${confirmDeleteOrder.id} deleted.`);
        }}
      />
    </div>
  );
}
