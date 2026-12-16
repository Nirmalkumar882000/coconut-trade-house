import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { toast } from 'sonner';
import { Eye, QrCode, CheckCircle2, Clock, XCircle, MapPin, ExternalLink, Truck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import { releaseOrderReservation } from '../../services/inventoryService';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';
import UpiQrCard from '../../components/ui/UpiQrCard';
import { formatCurrency, formatDate, formatNumber } from '../../utils/generators';
import { getMapSearchUrl } from '../../utils/mapLink';

export default function BuyerOrdersPage() {
  const { db, editItem, refresh } = useApp();
  const { activeBuyer } = useOutletContext();
  const [viewOrder, setViewOrder] = useState(null);
  const [utr, setUtr] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(null);

  const myOrders = activeBuyer ? db.orders.filter((o) => o.buyerId === activeBuyer.id) : [];

  useEffect(() => {
    if (!viewOrder || viewOrder.paymentStatus !== 'Pending Payment' || !viewOrder.paymentExpiresAt) {
      setSecondsLeft(null);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(viewOrder.paymentExpiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        releaseOrderReservation(viewOrder.id, '5-minute payment window expired');
        editItem(STORAGE_KEYS.ORDERS, viewOrder.id, { status: 'Expired', paymentStatus: 'Expired' });
        refresh();
        toast.error(`5-minute payment window expired for ${viewOrder.id}. Stock released.`);
        setViewOrder((prev) => (prev ? { ...prev, status: 'Expired', paymentStatus: 'Expired' } : null));
      }
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [viewOrder, editItem, refresh]);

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

  const handleSubmitPayment = (e) => {
    e.preventDefault();
    if (!utr.trim()) return toast.error('Enter UTR / Transaction reference.');
    const finalProof = proofUrl || viewOrder.paymentProofUrl || '';
    if (!finalProof) return toast.error('Please upload your payment screenshot.');
    editItem(STORAGE_KEYS.ORDERS, viewOrder.id, {
      upiReference: utr.trim(),
      paymentProofUrl: finalProof,
      paymentStatus: 'Pending Verification',
      paidAt: new Date().toISOString(),
    });
    toast.success(`Payment proof & UTR submitted for ${viewOrder.id}.`);
    setViewOrder((prev) => ({
      ...prev,
      upiReference: utr.trim(),
      paymentProofUrl: finalProof,
      paymentStatus: 'Pending Verification',
    }));
  };

  const handleCancelOrder = (order) => {
    releaseOrderReservation(order.id, 'Cancelled by buyer');
    editItem(STORAGE_KEYS.ORDERS, order.id, { status: 'Cancelled', paymentStatus: 'Cancelled' });
    refresh();
    toast.info(`Order ${order.id} cancelled and stock released.`);
    setViewOrder(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">My Orders & Payment Verification</h1>
        <p className="text-xs text-slate-500">Track 5-minute payment locks, draft orders, UPI/QR proof, invoices, and delivery confirmation.</p>
      </div>

      <DataTable
        columns={[
          { key: 'id', label: 'Order ID', render: (r) => <span className="font-mono font-semibold text-emerald-700">{r.id}</span> },
          { key: 'orderDate', label: 'Date', render: (r) => formatDate(r.orderDate) },
          { key: 'items', label: 'Items', sortable: false, render: (r) => (r.items || []).map((i) => `${i.productName} × ${i.quantity}`).join(', ') },
          { key: 'grandTotal', label: 'Total', align: 'right', render: (r) => <span className="font-mono font-bold">{formatCurrency(r.grandTotal)}</span> },
          { key: 'paymentStatus', label: 'Payment', render: (r) => <StatusBadge status={r.paymentStatus || r.paymentType} /> },
          {
            key: 'delivery',
            label: 'Delivery',
            sortable: false,
            render: (r) => {
              const del = db.deliveries.find((d) => d.orderId === r.id);
              return del ? <StatusBadge status={del.status} /> : <span className="text-xs text-slate-400">-</span>;
            },
          },
          { key: 'status', label: 'Order Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'actions',
            label: 'Details / Pay',
            sortable: false,
            align: 'right',
            render: (r) => (
              <button
                onClick={() => {
                  setViewOrder(r);
                  setUtr(r.upiReference || '');
                  setProofUrl(r.paymentProofUrl || '');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                {r.paymentStatus === 'Pending Payment' ? <QrCode className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {r.paymentStatus === 'Pending Payment' ? 'Pay QR (Draft)' : 'Details'}
              </button>
            ),
          },
        ]}
        data={myOrders}
        searchPlaceholder="Search order ID, status..."
        emptyTitle="No orders yet"
        emptyDescription="Browse the product catalogue to place your first order."
      />

      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title={`Order Details — ${viewOrder?.id || ''}`} size="lg">
        {viewOrder && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
              <div>
                <p className="font-bold text-slate-900">Order Date: {formatDate(viewOrder.orderDate)} • Terms: {viewOrder.paymentType}</p>
                <p className="text-slate-500 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                  {viewOrder.deliveryAddress} {viewOrder.deliveryDigiPin ? `• DIGIPIN: ${viewOrder.deliveryDigiPin}` : ''}
                  <a href={getMapSearchUrl(viewOrder.deliveryAddress, viewOrder.deliveryDigiPin)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold hover:underline ml-1">
                    Map <ExternalLink className="h-3 w-3" />
                  </a>
                </p>
              </div>
              <div className="flex gap-2">
                <StatusBadge status={viewOrder.paymentStatus || viewOrder.paymentType} />
                <StatusBadge status={viewOrder.status} />
              </div>
            </div>

            {secondsLeft !== null && viewOrder.paymentStatus === 'Pending Payment' && (
              <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2">
                <span className="flex items-center gap-1.5 font-bold text-amber-900">
                  <Clock className="h-4 w-4 text-amber-700" /> 5-Min Payment Window Remaining
                </span>
                <span className="font-mono text-sm font-extrabold text-amber-900">
                  {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:{String(secondsLeft % 60).padStart(2, '0')}
                </span>
              </div>
            )}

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
                <p className="mb-1.5 font-semibold text-slate-700">Uploaded Payment Screenshot</p>
                <img src={viewOrder.paymentProofUrl} alt="Payment Proof" className="max-h-40 rounded-lg border border-slate-200 object-contain bg-white" />
              </div>
            )}

            {(() => {
              const del = db.deliveries.find((d) => d.orderId === viewOrder.id);
              const veh = del ? db.vehicles.find((v) => v.id === del.vehicleId) : null;
              if (!del) return null;
              return (
                <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                      <Truck className="h-4 w-4 text-sky-700" /> Dispatch & Delivery Status
                    </span>
                    <StatusBadge status={del.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                    <p>Vehicle: <span className="font-semibold text-slate-800">{veh?.vehicleNumber || del.vehicleId || '-'}</span></p>
                    <p>Driver: <span className="font-semibold text-slate-800">{del.driverName || '-'}</span></p>
                    <p>Dispatch Date: <span className="font-semibold text-slate-800">{formatDate(del.dispatchDate)}</span></p>
                    <p>Delivered Date: <span className="font-semibold text-slate-800">{del.deliveryDate ? formatDate(del.deliveryDate) : 'Pending'}</span></p>
                  </div>
                  {del.status === 'Delivered' && (del.signatureDataUrl || del.photoDataUrl) && (
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-sky-200/70">
                      {del.signatureDataUrl && (
                        <div>
                          <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Buyer Signature</p>
                          <img src={del.signatureDataUrl} alt="Signature" className="h-16 w-full rounded-lg border border-slate-200 bg-white object-contain p-1" />
                        </div>
                      )}
                      {del.photoDataUrl && (
                        <div>
                          <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Delivery Photo</p>
                          <img src={del.photoDataUrl} alt="Delivery" className="h-16 w-full rounded-lg border border-slate-200 object-cover" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {!viewOrder.paymentVerified && viewOrder.paymentType === 'Advance' && !['Expired', 'Cancelled'].includes(viewOrder.status) && (
              <form onSubmit={handleSubmitPayment} className="space-y-3 border-t border-slate-100 pt-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">UPI UTR / Transaction ID *</label>
                    <input
                      required
                      value={utr}
                      onChange={(e) => setUtr(e.target.value)}
                      placeholder="Enter UPI UTR / Transaction ID"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Payment Screenshot *</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofUpload}
                      className="w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-emerald-800"
                    />
                  </div>
                </div>
                {proofUrl && proofUrl !== viewOrder.paymentProofUrl && (
                  <img src={proofUrl} alt="Preview" className="h-28 rounded-lg border border-slate-200 object-contain bg-white" />
                )}
                <div className="flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleCancelOrder(viewOrder)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel Order
                  </button>
                  <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-bold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Submit UTR & Screenshot
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
