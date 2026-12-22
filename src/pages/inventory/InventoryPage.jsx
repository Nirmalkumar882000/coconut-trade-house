import React, { useState } from 'react';
import { toast } from 'sonner';
import { SlidersHorizontal, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { calcAvailableStock } from '../../utils/calculations';
import { adjustStock } from '../../services/inventoryService';
import { formatCurrency, formatDate, formatDateTime, formatNumber, generateSequentialCode, todayDate } from '../../utils/generators';

export default function InventoryPage({ mode = 'overview' }) {
  const { db, createItem, editItem, removeItem, refresh } = useApp();
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjForm, setAdjForm] = useState({ type: 'Stock Adjustment', qty: 0, notes: '' });
  const [confirmAdj, setConfirmAdj] = useState(false);

  const [addModal, setAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    item: 'Ripe Coconut',
    grade: 'Grade A',
    unit: 'KG',
    receivedQty: 500,
    purchaseCost: 17000,
    farmerId: '',
    purchaseDate: todayDate(),
  });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const getFarmerName = (id) => db.farmOwners.find((f) => f.id === id)?.name || (id || 'Manual Entry');
  const getBuyerName = (id) => db.buyers.find((b) => b.id === id)?.businessName || id;

  const categoryMap = {
    ripe: 'Ripe Coconut',
    tender: 'Tender Coconut',
    kopparai: 'Kopparai',
    husk: 'Husk',
  };

  const filteredStock = db.inventory.filter((s) => {
    if (categoryMap[mode]) return s.item === categoryMap[mode];
    return true;
  });

  const ensureCatalogueEntry = (itemType, grade, unit, costPerUnit, publishNow = true) => {
    const existing = db.catalogue.find(
      (c) =>
        (c.coconutType || '').trim().toLowerCase() === (itemType || '').trim().toLowerCase() &&
        (c.grade || '').trim().toLowerCase() === (grade || '').trim().toLowerCase()
    );
    if (existing) {
      if (publishNow && !existing.published) {
        editItem(STORAGE_KEYS.CATALOGUE, existing.id, { published: true });
      }
      return;
    }
    const defaultPrice = costPerUnit > 0 ? Math.round(costPerUnit * 1.15) : (itemType === 'Tender Coconut' ? 34 : itemType === 'Kopparai' ? 115 : itemType === 'Husk' ? 4 : 40);
    createItem(STORAGE_KEYS.CATALOGUE, {
      id: generateSequentialCode('CAT', db.catalogue),
      name: `${itemType} - ${grade}`,
      coconutType: itemType,
      grade,
      unit: unit || 'KG',
      sellingPrice: defaultPrice,
      gstPercent: 0,
      published: publishNow,
      description: `Fresh ${itemType} (${grade}) ready for Buyer Portal order`,
      imageBg: 'bg-emerald-100',
    });
  };

  const handleAddManualStock = (e) => {
    e.preventDefault();
    const qty = Number(addForm.receivedQty || 0);
    if (qty <= 0) return toast.error('Quantity must be greater than 0.');
    const id = generateSequentialCode('STK', db.inventory);
    const cost = Number(addForm.purchaseCost || 0);
    createItem(STORAGE_KEYS.INVENTORY, {
      id,
      item: addForm.item,
      grade: addForm.grade,
      unit: addForm.unit,
      receivedQty: qty,
      weightKg: qty,
      reservedQty: 0,
      soldQty: 0,
      adjustedQty: 0,
      purchaseDate: addForm.purchaseDate,
      farmerId: addForm.farmerId || null,
      purchaseBillId: 'MANUAL',
      purchaseCost: cost,
      transportCharge: 0,
      labourCharge: 0,
      makamai: 0,
      otherCharges: 0,
      totalCost: cost,
      status: 'Published',
    });
    createItem(STORAGE_KEYS.STOCK_MOVEMENTS, {
      id: generateSequentialCode('MOV', db.stockMovements),
      stockId: id,
      type: 'Stock In',
      qty,
      reference: 'MANUAL',
      date: addForm.purchaseDate,
      notes: 'Manual inventory addition',
    });
    ensureCatalogueEntry(addForm.item, addForm.grade, addForm.unit, cost / qty, true);
    toast.success(`Stock lot ${id} added & synced to Buyer Portal catalogue.`);
    setAddModal(false);
  };

  const handleConfirmAdjustment = () => {
    const res = adjustStock({
      stockId: adjustModal.id,
      type: adjForm.type,
      qty: Number(adjForm.qty),
      notes: adjForm.notes,
    });
    if (!res.ok) {
      toast.error(res.error);
    } else {
      toast.success(`Stock ${adjustModal.id} updated (${adjForm.type}).`);
      refresh();
      setAdjustModal(null);
    }
  };

  const stockColumns = [
    { key: 'id', label: 'Stock ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    {
      key: 'item',
      label: 'Item & Grade',
      render: (r) => (
        <div>
          <p className="font-medium text-[#1E293B]">{r.item}</p>
          <p className="text-xs text-[#64748B]">{r.grade} • {r.unit}</p>
        </div>
      ),
    },
    { key: 'purchaseBillId', label: 'Bill / Farmer', render: (r) => <div><p className="font-medium">{r.purchaseBillId}</p><p className="text-xs text-[#64748B]">{getFarmerName(r.farmerId)}</p></div> },
    { key: 'receivedQty', label: 'Received', align: 'right', render: (r) => formatNumber(r.receivedQty) },
    { key: 'reservedQty', label: 'Reserved', align: 'right', render: (r) => <span className="text-amber-700">{formatNumber(r.reservedQty)}</span> },
    { key: 'soldQty', label: 'Sold', align: 'right', render: (r) => formatNumber(r.soldQty) },
    {
      key: 'available',
      label: 'Available',
      align: 'right',
      sortable: false,
      render: (r) => {
        const avail = calcAvailableStock(r);
        return <span className={`font-bold ${avail > 0 ? 'text-[#176B45]' : 'text-slate-400'}`}>{formatNumber(avail)} {r.unit}</span>;
      },
    },
    { key: 'totalCost', label: 'Total Cost', align: 'right', render: (r) => formatCurrency(r.totalCost) },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            const next = r.status === 'Published' ? 'In Inventory' : 'Published';
            editItem(STORAGE_KEYS.INVENTORY, r.id, { status: next });
            if (next === 'Published') {
              ensureCatalogueEntry(r.item, r.grade, r.unit, Number(r.totalCost || 0) / Math.max(1, Number(r.receivedQty || 1)), true);
            }
            toast.success(`${r.id} status updated to ${next}.`);
          }}
          title="Click to toggle Published / In Inventory"
        >
          <StatusBadge status={r.status} />
        </button>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1">
          <button
            onClick={() => {
              setAdjustModal(r);
              setAdjForm({ type: 'Stock Adjustment', qty: 0, notes: '' });
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Adjust
          </button>
          <button
            onClick={() => setConfirmDelete(r)}
            title="Delete Stock Lot"
            className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const movementColumns = [
    { key: 'id', label: 'Movement ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'stockId', label: 'Stock ID' },
    { key: 'type', label: 'Type', render: (r) => <StatusBadge status={r.type === 'Stock In' ? 'Active' : r.type === 'Reservation' ? 'Reserved' : 'Invoiced'} /> },
    { key: 'qty', label: 'Quantity', align: 'right', render: (r) => formatNumber(r.qty) },
    { key: 'reference', label: 'Reference' },
    { key: 'notes', label: 'Notes' },
  ];

  const reservationColumns = [
    { key: 'id', label: 'Res ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'orderId', label: 'Order ID' },
    { key: 'buyerId', label: 'Buyer', render: (r) => getBuyerName(r.buyerId) },
    { key: 'stockId', label: 'Stock Lot' },
    { key: 'qty', label: 'Reserved Qty', align: 'right', render: (r) => formatNumber(r.qty) },
    { key: 'expiresAt', label: 'Expires At', render: (r) => formatDateTime(r.expiresAt) },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            const next = r.status === 'Published' ? 'In Inventory' : 'Published';
            editItem(STORAGE_KEYS.INVENTORY, r.id, { status: next });
            if (next === 'Published') {
              ensureCatalogueEntry(r.item, r.grade, r.unit, Number(r.totalCost || 0) / Math.max(1, Number(r.receivedQty || 1)), true);
            }
            toast.success(`${r.id} status updated to ${next}.`);
          }}
          title="Click to toggle Published / In Inventory"
        >
          <StatusBadge status={r.status} />
        </button>
      ),
    },
  ];

  const pageTitle =
    mode === 'movements'
      ? 'Stock Movements History (F18)'
      : mode === 'reservations'
      ? 'Stock Reservations (F22)'
      : categoryMap[mode]
      ? `${categoryMap[mode]} Inventory (F18)`
      : 'Inventory Overview (F18)';

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        description="Centralized coconut stock ledger. Available Stock = Received - Reserved - Sold - Adjustments."
        breadcrumbs={[{ label: 'Inventory' }, { label: pageTitle }]}
        actions={
          mode !== 'movements' && mode !== 'reservations' ? (
            <button onClick={() => setAddModal(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125537]">
              <Plus className="h-4 w-4" /> Add Manual Stock
            </button>
          ) : null
        }
      />

      {mode === 'movements' ? (
        <DataTable columns={movementColumns} data={db.stockMovements} searchPlaceholder="Search stock ID, reference..." searchKeys={['id', 'stockId', 'reference', 'type']} />
      ) : mode === 'reservations' ? (
        <DataTable columns={reservationColumns} data={db.reservations} searchPlaceholder="Search order ID, stock ID..." searchKeys={['id', 'orderId', 'stockId', 'status']} />
      ) : (
        <DataTable
          columns={stockColumns}
          data={filteredStock}
          searchPlaceholder="Search stock ID, grade, bill..."
          searchKeys={['id', 'item', 'grade', 'purchaseBillId']}
          filters={
            mode === 'overview'
              ? [{ key: 'item', label: 'Category', options: ['Ripe Coconut', 'Tender Coconut', 'Kopparai', 'Husk'] }]
              : []
          }
          emptyTitle="No inventory stock lots yet"
          emptyDescription="Stock is added automatically when you generate a Purchase Bill, or you can add opening stock manually."
          emptyAction={
            <button onClick={() => setAddModal(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-4 w-4" /> Add Manual Stock
            </button>
          }
        />
      )}

      {/* Add Manual Stock Modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add Manual Stock Lot" size="sm">
        <form onSubmit={handleAddManualStock} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Category</label>
            <select value={addForm.item} onChange={(e) => setAddForm({ ...addForm, item: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Ripe Coconut</option><option>Tender Coconut</option><option>Kopparai</option><option>Husk</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Grade</label>
              <input value={addForm.grade} onChange={(e) => setAddForm({ ...addForm, grade: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Unit</label>
              <select value={addForm.unit} onChange={(e) => setAddForm({ ...addForm, unit: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option>KG</option><option>Number</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Quantity *</label>
              <input type="number" min="1" required value={addForm.receivedQty} onChange={(e) => setAddForm({ ...addForm, receivedQty: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Purchase Cost (₹)</label>
              <input type="number" min="0" value={addForm.purchaseCost} onChange={(e) => setAddForm({ ...addForm, purchaseCost: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Add Stock</button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal open={!!adjustModal} onClose={() => setAdjustModal(null)} title={`Adjust Stock (${adjustModal?.id})`} size="sm">
        {adjustModal && (
          <div className="space-y-4">
            <div className="rounded-lg bg-[#F5F8F5] p-3 text-xs">
              <p className="font-semibold">{adjustModal.item} - {adjustModal.grade}</p>
              <p className="text-[#64748B]">Currently Available: {calcAvailableStock(adjustModal)} {adjustModal.unit}</p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Adjustment Type</label>
              <select value={adjForm.type} onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option value="Stock Adjustment">Stock Adjustment (Reduce / Spoilage)</option>
                <option value="Stock In">Manual Stock In (Add)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Quantity ({adjustModal.unit})</label>
              <input type="number" min="1" value={adjForm.qty} onChange={(e) => setAdjForm({ ...adjForm, qty: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Reason / Notes</label>
              <input value={adjForm.notes} onChange={(e) => setAdjForm({ ...adjForm, notes: e.target.value })} placeholder="e.g. Spoilage / Yard recount" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="button" onClick={() => setConfirmAdj(true)} className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Apply Adjustment</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmAdj}
        onClose={() => setConfirmAdj(false)}
        title="Confirm Stock Adjustment"
        message={`Apply ${adjForm.type} of ${adjForm.qty} units on ${adjustModal?.id}?`}
        confirmText="Apply"
        tone="amber"
        onConfirm={handleConfirmAdjustment}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Stock Lot"
        message={`Delete stock lot ${confirmDelete?.id}?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.INVENTORY, confirmDelete.id);
          toast.success(`Stock lot ${confirmDelete.id} deleted.`);
        }}
      />
    </div>
  );
}
