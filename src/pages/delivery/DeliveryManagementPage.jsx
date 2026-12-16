import React, { useState, useRef } from 'react';
import { toast } from 'sonner';
import { Truck, CheckCircle2, Eraser, Eye } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatDate, formatNumber, todayDate, generateSequentialCode } from '../../utils/generators';

export default function DeliveryManagementPage() {
  const { db, createItem, editItem } = useApp();
  const [podModal, setPodModal] = useState(null);
  const [viewPod, setViewPod] = useState(null);
  const [podForm, setPodForm] = useState({ vehicleId: '', driverName: '', codCollected: 0, photoDataUrl: '', notes: '' });
  const [hasSig, setHasSig] = useState(false);
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);

  const getBuyerName = (id) => db.buyers.find((b) => b.id === id)?.businessName || id;

  const openPod = (del) => {
    setPodModal(del);
    setHasSig(Boolean(del.signatureDataUrl));
    setPodForm({
      vehicleId: del.vehicleId || db.vehicles[0]?.id || '',
      driverName: del.driverName || db.vehicles[0]?.driverName || '',
      codCollected: del.codCollected || 0,
      photoDataUrl: del.photoDataUrl || '',
      notes: del.notes || '',
    });
  };

  const startDraw = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawingRef.current = true;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#176B45';
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSig(true);
  };

  const stopDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    setHasSig(false);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      toast.warning('Large image selected; LocalStorage has ~5MB browser quota.');
    }
    const reader = new FileReader();
    reader.onload = () => setPodForm((f) => ({ ...f, photoDataUrl: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleConfirmDelivery = (e) => {
    e.preventDefault();
    const sigUrl = canvasRef.current && hasSig ? canvasRef.current.toDataURL() : podModal.signatureDataUrl;
    if (!sigUrl || !podForm.photoDataUrl) {
      toast.error('Both Buyer Signature AND Delivery Photo are mandatory to mark as Delivered (F25).');
      return;
    }

    editItem(STORAGE_KEYS.DELIVERIES, podModal.id, {
      vehicleId: podForm.vehicleId,
      driverName: podForm.driverName,
      deliveryDate: todayDate(),
      status: 'Delivered',
      codCollected: Number(podForm.codCollected || 0),
      signatureDataUrl: sigUrl,
      photoDataUrl: podForm.photoDataUrl,
      notes: podForm.notes,
    });
    editItem(STORAGE_KEYS.SALES_INVOICES, podModal.invoiceId, { deliveryStatus: 'Delivered' });
    editItem(STORAGE_KEYS.ORDERS, podModal.orderId, { status: 'Delivered' });
    const b = db.buyers.find((x) => x.id === podModal.buyerId);
    createItem(STORAGE_KEYS.MESSAGE_HISTORY, {
      id: generateSequentialCode('MSG', db.messageHistory),
      date: new Date().toISOString(),
      channel: 'SMS',
      recipientType: 'Buyer',
      recipientId: podModal.buyerId,
      recipientName: b?.businessName || podModal.buyerId,
      content: `Order ${podModal.orderId} (Invoice ${podModal.invoiceId}) delivered with POD signature & photo.`,
      status: 'Logged (Local Demo)',
    });

    toast.success(`Delivery ${podModal.id} marked Delivered with POD!`);
    setPodModal(null);
  };

  const columns = [
    { key: 'id', label: 'Delivery ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'invoiceId', label: 'Invoice / Order', render: (r) => <div><p className="font-medium">{r.invoiceId}</p><p className="text-xs text-[#64748B]">{r.orderId}</p></div> },
    { key: 'buyerId', label: 'Buyer', render: (r) => getBuyerName(r.buyerId) },
    { key: 'driverName', label: 'Driver' },
    { key: 'dispatchDate', label: 'Dispatched', render: (r) => formatDate(r.dispatchDate) },
    { key: 'deliveredQty', label: 'Qty', align: 'right', render: (r) => formatNumber(r.deliveredQty) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'POD',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1">
          {r.status === 'Ready to Dispatch' && (
            <button
              onClick={() => {
                editItem(STORAGE_KEYS.DELIVERIES, r.id, { status: 'Dispatched', dispatchDate: todayDate() });
                editItem(STORAGE_KEYS.SALES_INVOICES, r.invoiceId, { deliveryStatus: 'Dispatched' });
                editItem(STORAGE_KEYS.ORDERS, r.orderId, { status: 'Dispatched' });
                const b = db.buyers.find((x) => x.id === r.buyerId);
                createItem(STORAGE_KEYS.MESSAGE_HISTORY, {
                  id: generateSequentialCode('MSG', db.messageHistory),
                  date: new Date().toISOString(),
                  channel: 'WhatsApp',
                  recipientType: 'Buyer',
                  recipientId: r.buyerId,
                  recipientName: b?.businessName || r.buyerId,
                  content: `Order ${r.orderId} (Invoice ${r.invoiceId}) has been dispatched with driver ${r.driverName || 'assigned'}.`,
                  status: 'Logged (Local Demo)',
                });
                toast.success(`${r.id} dispatched & buyer notified!`);
              }}
              className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <Truck className="h-3.5 w-3.5" /> Dispatch
            </button>
          )}
          {r.status === 'Dispatched' && (
            <button onClick={() => openPod(r)} className="inline-flex items-center gap-1 rounded-md bg-[#176B45] px-2.5 py-1 text-xs font-medium text-white">
              <Truck className="h-3.5 w-3.5" /> Capture POD
            </button>
          )}
          {r.status === 'Delivered' && (
            <button onClick={() => setViewPod(r)} className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">
              <Eye className="h-3.5 w-3.5" /> View POD
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Management & Proof of Delivery (F25)"
        description="Assign vehicles/drivers and capture mandatory buyer signature & delivery photo before marking Delivered."
        breadcrumbs={[{ label: 'Delivery Management' }, { label: 'Delivery Orders' }]}
      />

      <DataTable columns={columns} data={db.deliveries} searchPlaceholder="Search delivery ID, invoice, driver..." searchKeys={['id', 'invoiceId', 'driverName', 'status']} />

      <Modal open={!!podModal} onClose={() => setPodModal(null)} title={`Capture Delivery Proof (${podModal?.id})`} size="md">
        {podModal && (
          <form onSubmit={handleConfirmDelivery} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Vehicle</label>
                <select
                  value={podForm.vehicleId}
                  onChange={(e) => {
                    const v = db.vehicles.find((x) => x.id === e.target.value);
                    setPodForm({ ...podForm, vehicleId: e.target.value, driverName: v?.driverName || '' });
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {db.vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleNumber} ({v.driverName})</option>)}
                </select>
              </div>
              {podModal.paymentMode === 'Cash on Delivery' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">COD Cash Collected (₹)</label>
                  <input type="number" value={podForm.codCollected} onChange={(e) => setPodForm({ ...podForm, codCollected: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
              )}
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-[#64748B]">Buyer Signature (Canvas) *</label>
                <button type="button" onClick={clearCanvas} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline">
                  <Eraser className="h-3 w-3" /> Clear
                </button>
              </div>
              <canvas
                ref={canvasRef}
                width={420}
                height={120}
                onMouseDown={startDraw}
                onMouseMove={draw}
                onMouseUp={stopDraw}
                onMouseLeave={stopDraw}
                onTouchStart={startDraw}
                onTouchMove={draw}
                onTouchEnd={stopDraw}
                className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 cursor-crosshair touch-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Delivery Photo (Local Upload) *</label>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="w-full text-xs" />
              {podForm.photoDataUrl && <img src={podForm.photoDataUrl} alt="Delivery Proof" className="mt-2 h-24 rounded-lg border border-slate-200 object-cover" />}
              <p className="mt-1 text-[11px] text-[#64748B]">Stored locally in browser LocalStorage (keep images compact due to ~5MB browser quota).</p>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPodModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Confirm Delivery</button>
            </div>
          </form>
        )}
      </Modal>
      <Modal open={!!viewPod} onClose={() => setViewPod(null)} title={`Proof of Delivery — ${viewPod?.id || ''}`} size="md">
        {viewPod && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
              <div><span className="text-slate-500">Invoice / Order</span><p className="font-bold">{viewPod.invoiceId} / {viewPod.orderId}</p></div>
              <div><span className="text-slate-500">Delivered Date</span><p className="font-bold">{formatDate(viewPod.deliveryDate)}</p></div>
              <div><span className="text-slate-500">Driver</span><p className="font-semibold">{viewPod.driverName}</p></div>
              <div><span className="text-slate-500">COD Collected</span><p className="font-semibold">₹{viewPod.codCollected || 0}</p></div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1 font-semibold text-slate-600">Buyer Signature</p>
                {viewPod.signatureDataUrl ? <img src={viewPod.signatureDataUrl} alt="Signature" className="h-24 w-full rounded-xl border border-slate-200 bg-white object-contain p-2" /> : <p className="text-slate-400">No signature</p>}
              </div>
              <div>
                <p className="mb-1 font-semibold text-slate-600">Delivery Photo</p>
                {viewPod.photoDataUrl ? <img src={viewPod.photoDataUrl} alt="Delivery" className="h-24 w-full rounded-xl border border-slate-200 object-cover" /> : <p className="text-slate-400">No photo</p>}
              </div>
            </div>
            {viewPod.notes && <p className="text-slate-600"><span className="font-semibold">Notes:</span> {viewPod.notes}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
