import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FileText, Printer, Plus, AlertTriangle, Trash2, Truck, IndianRupee } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { getAvailableByProduct, deductStockForSale } from '../../services/inventoryService';
import { calcDeliveryChargeFromSlabs, calcSalesInvoiceTotals } from '../../utils/calculations';
import { computeBuyerLedgers } from '../../services/ledgerService';
import { generateSequentialCode, formatCurrency, formatDate, formatNumber, todayDate } from '../../utils/generators';

export default function DirectSaleAndInvoicesPage({ initialTab = 'direct' }) {
  const { db, createItem, removeItem, refresh } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState(initialTab);
  const [confirmDeleteInv, setConfirmDeleteInv] = useState(null);
  const [buyerId, setBuyerId] = useState(db.buyers[0]?.id || '');
  const [prodId, setProdId] = useState(db.catalogue[0]?.id || '');
  const [qty, setQty] = useState(100);
  const [unitPrice, setUnitPrice] = useState(db.catalogue[0]?.sellingPrice || 42);
  const [discount, setDiscount] = useState(0);
  const [manualDelivery, setManualDelivery] = useState(0);
  const [paymentTerms, setPaymentTerms] = useState('Credit');
  const [confirmSale, setConfirmSale] = useState(false);
  const [viewInvoice, setViewInvoice] = useState(null);

  const buyerLedgers = useMemo(
    () => computeBuyerLedgers(db.buyers, db.salesInvoices, db.buyerPayments),
    [db.buyers, db.salesInvoices, db.buyerPayments]
  );

  const buyer = db.buyers.find((b) => b.id === buyerId);
  const buyerLedger = buyerLedgers.find((l) => l.buyer.id === buyerId);
  const prod = db.catalogue.find((c) => c.id === prodId);
  const avail = prod ? getAvailableByProduct(prod.coconutType, prod.grade) : 0;

  const slabRes = calcDeliveryChargeFromSlabs(Number(qty || 0), Number(buyer?.distanceKm || 25), db.settings?.deliverySlabs || []);
  const deliveryCharge = slabRes.matched ? slabRes.charge : Number(manualDelivery || 0);

  const totals = calcSalesInvoiceTotals(
    prod ? [{ productName: prod.name, coconutType: prod.coconutType, grade: prod.grade, quantity: Number(qty || 0), unit: prod.unit, unitPrice: Number(unitPrice || 0), gstPercent: prod.gstPercent }] : [],
    deliveryCharge,
    Number(discount || 0),
    Boolean(db.traderProfile?.gstRegistered)
  );

  const handleConfirmDirectSale = () => {
    if (!buyer || !prod) return;
    if (Number(qty) <= 0 || Number(qty) > avail) {
      toast.error(`Invalid quantity. Available stock: ${avail}`);
      return;
    }
    if (paymentTerms === 'Credit' && (Number(buyer.creditLimit || 0) <= 0 || buyerLedger?.creditBlocked)) {
      toast.error('Buyer is not eligible for Credit (over limit / overdue / no credit limit). Use Advance or COD.');
      return;
    }

    const invId = generateSequentialCode('INV', db.salesInvoices);
    const orderId = generateSequentialCode('ORD', db.orders);
    const res = deductStockForSale({ invoiceId: invId, items: totals.items });
    if (!res.ok) return toast.error(res.error);

    const dueDays = paymentTerms === 'Credit' ? Number(buyer.creditDays || 15) : 0;
    const dueDate = new Date(Date.now() + dueDays * 86400000).toISOString().split('T')[0];

    const newInvoice = {
      id: invId,
      orderId,
      buyerId: buyer.id,
      date: todayDate(),
      dueDate,
      items: totals.items,
      subtotal: totals.subtotal,
      totalGst: totals.totalGst,
      deliveryCharge: totals.deliveryCharge,
      discount: totals.discount,
      grandTotal: totals.grandTotal,
      amountPaid: 0,
      paymentTerms,
      paymentStatus: 'Buyer Outstanding',
      deliveryStatus: 'Dispatched',
    };

    createItem(STORAGE_KEYS.ORDERS, {
      id: orderId,
      buyerId: buyer.id,
      orderDate: todayDate(),
      source: 'Direct Sale',
      items: totals.items,
      deliveryCharge: totals.deliveryCharge,
      grandTotal: totals.grandTotal,
      paymentType: paymentTerms,
      deliveryAddress: buyer.address,
      status: 'Invoiced',
      invoiceId: invId,
    });
    createItem(STORAGE_KEYS.SALES_INVOICES, newInvoice);

    const veh = db.vehicles[0];
    createItem(STORAGE_KEYS.DELIVERIES, {
      id: generateSequentialCode('DEL', db.deliveries),
      orderId,
      invoiceId: invId,
      buyerId: buyer.id,
      vehicleId: veh?.id || '',
      driverName: veh?.driverName || '',
      dispatchDate: todayDate(),
      deliveryDate: null,
      status: 'Dispatched',
      paymentMode: paymentTerms,
      codCollected: 0,
      deliveredQty: Number(qty),
      signatureDataUrl: '',
      photoDataUrl: '',
      notes: 'Direct Sale dispatch',
    });

    refresh();
    toast.success(`Invoice ${invId} created & stock deducted!`);
    setViewInvoice(newInvoice);
    setTab('invoices');
  };

  const getBuyer = (id) => db.buyers.find((b) => b.id === id);

  const invoiceColumns = [
    { key: 'id', label: 'Invoice No', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'buyerId', label: 'Buyer', render: (r) => getBuyer(r.buyerId)?.businessName },
    { key: 'grandTotal', label: 'Total', align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span> },
    { key: 'amountPaid', label: 'Paid', align: 'right', render: (r) => formatCurrency(r.amountPaid || 0) },
    { key: 'paymentStatus', label: 'Payment', render: (r) => <StatusBadge status={r.paymentStatus} /> },
    { key: 'deliveryStatus', label: 'Delivery', render: (r) => <StatusBadge status={r.deliveryStatus} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end items-center gap-1">
          {r.deliveryStatus !== 'Delivered' && (
            <button onClick={() => navigate('/sales?tab=delivery')} className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-1 text-xs font-medium text-white hover:bg-sky-700" title="Go to Delivery POD">
              <Truck className="h-3.5 w-3.5" /> POD
            </button>
          )}
          {r.paymentStatus !== 'Paid' && (
            <button onClick={() => navigate('/finance?tab=buyer-pay')} className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-800" title="Collect Buyer Payment">
              <IndianRupee className="h-3.5 w-3.5" /> Pay
            </button>
          )}
          <button onClick={() => setViewInvoice(r)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium hover:bg-slate-50">
            <FileText className="h-3.5 w-3.5" /> Print
          </button>
          <button onClick={() => setConfirmDeleteInv(r)} title="Delete Invoice" className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Direct Sales & Sales Invoices (F24)"
        description="Sell directly to registered buyers, markets, or factories with shared inventory, delivery slabs, and GST billing."
        breadcrumbs={[{ label: 'Sales Management' }, { label: 'Direct Sales & Invoices' }]}
      />

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button onClick={() => setTab('direct')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === 'direct' ? 'bg-[#176B45] text-white' : 'bg-white text-[#64748B]'}`}>
          + Create Direct Sale
        </button>
        <button onClick={() => setTab('invoices')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === 'invoices' ? 'bg-[#176B45] text-white' : 'bg-white text-[#64748B]'}`}>
          Sales Invoices ({db.salesInvoices.length})
        </button>
      </div>

      {tab === 'direct' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Buyer / Market / Factory *</label>
                <select value={buyerId} onChange={(e) => setBuyerId(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  {db.buyers.map((b) => <option key={b.id} value={b.id}>{b.businessName} ({b.buyerType})</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Product & Grade *</label>
                <select
                  value={prodId}
                  onChange={(e) => {
                    const p = db.catalogue.find((c) => c.id === e.target.value);
                    setProdId(e.target.value);
                    if (p) setUnitPrice(p.sellingPrice);
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {db.catalogue.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Quantity ({prod?.unit}) — Available: {formatNumber(avail)}</label>
                <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Unit Price (₹) (Catalogue: {formatCurrency(prod?.sellingPrice)})</label>
                <input type="number" step="0.5" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Discount (₹)</label>
                <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Payment Terms</label>
                <select value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option value="Credit">Credit</option>
                  <option value="Advance">Advance</option>
                  <option value="Cash on Delivery">Cash on Delivery</option>
                </select>
              </div>
            </div>

            {Number(unitPrice) < Number(prod?.sellingPrice || 0) && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Price is below catalogue price ({formatCurrency(prod?.sellingPrice)}). Owner approval recommended (F24 Control).</span>
              </div>
            )}

            {!slabRes.matched && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Manual Delivery Charge (₹)</label>
                <input type="number" value={manualDelivery} onChange={(e) => setManualDelivery(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-[#1E293B]">Invoice Summary</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-[#64748B]">Subtotal</span><span>{formatCurrency(totals.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">GST ({db.traderProfile?.gstRegistered ? `${prod?.gstPercent || 0}%` : 'Non-GST'})</span><span>{formatCurrency(totals.totalGst)}</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Delivery Charge</span><span>{formatCurrency(totals.deliveryCharge)}</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Discount</span><span>-{formatCurrency(totals.discount)}</span></div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-[#176B45]">
                <span>Grand Total</span>
                <span>{formatCurrency(totals.grandTotal)}</span>
              </div>
            </div>
            <button onClick={() => setConfirmSale(true)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#176B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#125537]">
              <Plus className="h-4 w-4" /> Confirm Sale & Generate Invoice
            </button>
          </div>
        </div>
      ) : (
        <DataTable columns={invoiceColumns} data={db.salesInvoices} searchPlaceholder="Search invoice no, status..." searchKeys={['id', 'orderId', 'paymentStatus']} />
      )}

      <ConfirmDialog
        open={confirmSale}
        onClose={() => setConfirmSale(false)}
        title="Confirm Direct Sale & Invoice"
        message={`Generate invoice for ${buyer?.businessName} totaling ${formatCurrency(totals.grandTotal)} and deduct ${qty} ${prod?.unit} from inventory?`}
        confirmText="Generate Invoice"
        tone="primary"
        onConfirm={handleConfirmDirectSale}
      />

      {/* Printable Sales Invoice Modal */}
      <Modal
        open={!!viewInvoice}
        onClose={() => setViewInvoice(null)}
        title={`Sales Invoice ${viewInvoice?.id || ''}`}
        size="lg"
        footer={
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        }
      >
        {viewInvoice && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#176B45]">{db.traderProfile?.businessName}</h3>
                <p className="text-[#64748B]">{db.traderProfile?.address}</p>
                {db.traderProfile?.gstRegistered && <p className="font-medium">GSTIN: {db.traderProfile?.gstNumber}</p>}
              </div>
              <div className="text-right">
                <p className="font-bold text-sm">TAX INVOICE: {viewInvoice.id}</p>
                <p>Date: {formatDate(viewInvoice.date)}</p>
                <p>Due Date: {formatDate(viewInvoice.dueDate)}</p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-3">
              <p className="font-semibold">Bill To: {getBuyer(viewInvoice.buyerId)?.businessName}</p>
              <p className="text-[#64748B]">{getBuyer(viewInvoice.buyerId)?.address} • {getBuyer(viewInvoice.buyerId)?.mobile}</p>
            </div>

            <table className="w-full border border-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr><th className="p-2">Product</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Rate</th><th className="p-2 text-right">GST</th><th className="p-2 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {viewInvoice.items.map((it, idx) => (
                  <tr key={idx}><td className="p-2 font-medium">{it.productName}</td><td className="p-2 text-right">{formatNumber(it.quantity)} {it.unit}</td><td className="p-2 text-right">{formatCurrency(it.unitPrice)}</td><td className="p-2 text-right">{formatCurrency(it.gstAmount || 0)}</td><td className="p-2 text-right font-semibold">{formatCurrency(it.lineTotal)}</td></tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end">
              <div className="w-64 space-y-1 text-right">
                <p>Subtotal: {formatCurrency(viewInvoice.subtotal)}</p>
                <p>GST: {formatCurrency(viewInvoice.totalGst)}</p>
                <p>Delivery Charge: {formatCurrency(viewInvoice.deliveryCharge)}</p>
                <p className="border-t border-slate-200 pt-1 text-sm font-bold text-[#176B45]">Grand Total: {formatCurrency(viewInvoice.grandTotal)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={!!confirmDeleteInv}
        onClose={() => setConfirmDeleteInv(null)}
        title="Delete Sales Invoice"
        message={`Delete invoice ${confirmDeleteInv?.id}?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.SALES_INVOICES, confirmDeleteInv.id);
          toast.success(`Invoice ${confirmDeleteInv.id} deleted.`);
        }}
      />
    </div>
  );
}
