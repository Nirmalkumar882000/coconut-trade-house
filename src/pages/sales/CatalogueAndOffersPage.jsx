import React, { useState } from 'react';
import { toast } from 'sonner';
import { Globe, EyeOff, Pencil, Copy, ExternalLink, MessageSquare, Plus, Trash2, Package } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { getAvailableByProduct } from '../../services/inventoryService';
import { formatCurrency, formatDateTime, formatNumber, generateSequentialCode } from '../../utils/generators';
import { getProductImage } from '../../utils/productImages';

export default function CatalogueAndOffersPage({ initialTab = 'catalogue' }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const [tab, setTab] = useState(initialTab);
  const [editProd, setEditProd] = useState(null);
  const [isNewProd, setIsNewProd] = useState(false);
  const [confirmDeleteProd, setConfirmDeleteProd] = useState(null);
  const [selectedBuyers, setSelectedBuyers] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);

  const togglePublish = (item) => {
    const avail = getAvailableByProduct(item.coconutType, item.grade);
    const nextPublished = !item.published;
    editItem(STORAGE_KEYS.CATALOGUE, item.id, { published: nextPublished });
    if (nextPublished && avail <= 0) {
      toast.info(`${item.name} published as Out of Stock (Buyers can click Notify Me).`);
    } else {
      toast.success(`${item.name} ${nextPublished ? 'published to Buyer Portal' : 'unpublished'}.`);
    }
  };

  const openAddProduct = () => {
    setIsNewProd(true);
    setEditProd({
      name: '',
      coconutType: 'Ripe Coconut',
      grade: 'Grade A',
      unit: 'KG',
      gstPercent: 0,
      sellingPrice: 42,
      openingStock: 0,
      published: true,
      description: '',
    });
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    if (!editProd.name.trim()) return toast.error('Product name is required.');
    const payload = {
      name: editProd.name,
      coconutType: editProd.coconutType,
      grade: editProd.grade,
      unit: editProd.unit,
      sellingPrice: Number(editProd.sellingPrice || 0),
      gstPercent: Number(editProd.gstPercent || 0),
      published: Boolean(editProd.published),
      description: editProd.description,
      imageUrl: editProd.imageUrl || '',
    };
    if (isNewProd) {
      const id = generateSequentialCode('CAT', db.catalogue);
      createItem(STORAGE_KEYS.CATALOGUE, { ...payload, id, imageBg: 'bg-emerald-100' });
      const openingQty = Number(editProd.openingStock || 0);
      if (openingQty > 0) {
        const stkId = generateSequentialCode('STK', db.inventory);
        createItem(STORAGE_KEYS.INVENTORY, {
          id: stkId,
          item: payload.coconutType,
          grade: payload.grade,
          unit: payload.unit,
          receivedQty: openingQty,
          weightKg: payload.unit === 'KG' ? openingQty : 0,
          reservedQty: 0,
          soldQty: 0,
          adjustedQty: 0,
          purchaseDate: new Date().toISOString().split('T')[0],
          farmerId: null,
          purchaseBillId: 'CATALOGUE',
          purchaseCost: Math.round(openingQty * payload.sellingPrice * 0.8),
          transportCharge: 0,
          labourCharge: 0,
          makamai: 0,
          otherCharges: 0,
          totalCost: Math.round(openingQty * payload.sellingPrice * 0.8),
          status: 'Published',
        });
      }
      toast.success(`Product ${id} added to catalogue & synced to Buyer Portal.`);
    } else {
      editItem(STORAGE_KEYS.CATALOGUE, editProd.id, payload);
      toast.success('Catalogue product updated.');
    }
    setEditProd(null);
    setIsNewProd(false);
  };

  const buildOfferMessage = (buyer) => {
    const itemsText = selectedProducts
      .map((pid) => {
        const p = db.catalogue.find((c) => c.id === pid);
        if (!p) return '';
        const avail = getAvailableByProduct(p.coconutType, p.grade);
        return `${p.name}\nGrade: ${p.grade}\nAvailable Qty: ${formatNumber(avail)} ${p.unit}\nPrice: ${formatCurrency(p.sellingPrice)} / ${p.unit}`;
      })
      .filter(Boolean)
      .join('\n\n');

    return `Hello ${buyer.name} (${buyer.businessName}),\n\nToday available coconut stock:\n\n${itemsText || '[Select items]'}\n\nContact us for orders.\n- ${db.traderProfile?.businessName}`;
  };

  const handleCopyAndLogOffer = () => {
    if (selectedBuyers.length === 0 || selectedProducts.length === 0) {
      toast.error('Select at least one buyer and one product.');
      return;
    }
    selectedBuyers.forEach((bid) => {
      const buyer = db.buyers.find((b) => b.id === bid);
      if (!buyer) return;
      const msg = buildOfferMessage(buyer);
      createItem(STORAGE_KEYS.MESSAGE_HISTORY, {
        id: generateSequentialCode('MSG', db.messageHistory),
        date: new Date().toISOString(),
        channel: 'WhatsApp',
        recipientType: 'Buyer',
        recipientId: buyer.id,
        recipientName: buyer.businessName,
        content: msg,
        status: 'Logged (Local Demo)',
      });
    });
    const firstBuyer = db.buyers.find((b) => b.id === selectedBuyers[0]);
    if (firstBuyer) navigator.clipboard?.writeText(buildOfferMessage(firstBuyer));
    toast.success(`Offer logged in Message History for ${selectedBuyers.length} buyer(s) & copied!`);
  };

  const msgColumns = [
    { key: 'id', label: 'Msg ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'date', label: 'Timestamp', render: (r) => formatDateTime(r.date) },
    { key: 'channel', label: 'Channel', render: (r) => <StatusBadge status={r.channel === 'WhatsApp' ? 'Active' : 'In Inventory'} /> },
    { key: 'recipientName', label: 'Recipient', render: (r) => <div><p className="font-medium">{r.recipientName}</p><p className="text-xs text-[#64748B]">{r.recipientType}</p></div> },
    { key: 'content', label: 'Message', render: (r) => <p className="max-w-md truncate text-xs text-[#64748B]">{r.content}</p> },
    { key: 'status', label: 'Status' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Catalogue, WhatsApp Offers & Messages (F20–F21)"
        description="Manage selling prices, publish available stock to Buyer Portal, and generate WhatsApp stock offers."
        breadcrumbs={[{ label: 'Sales Management' }, { label: 'Catalogue & Offers' }]}
      />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'catalogue', label: `Product Catalogue (${db.catalogue.length})` },
          { id: 'offers', label: 'WhatsApp Offers (F21)' },
          { id: 'messages', label: `Message History (${db.messageHistory.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === t.id ? 'bg-[#176B45] text-white' : 'bg-white text-[#64748B] hover:bg-slate-100'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'catalogue' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={openAddProduct} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125537]">
              <Plus className="h-4 w-4" /> Add Product
            </button>
          </div>
          {db.catalogue.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center space-y-3">
              <Package className="mx-auto h-10 w-10 text-slate-300" />
              <p className="text-sm font-semibold text-[#1E293B]">No catalogue products yet</p>
              <p className="text-xs text-[#64748B]">Add coconut products with grades, units, and selling prices.</p>
              <button onClick={openAddProduct} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
                <Plus className="h-4 w-4" /> Add First Product
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {db.catalogue.map((item) => {
                const avail = getAvailableByProduct(item.coconutType, item.grade);
                return (
                  <div key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="relative h-36 bg-slate-50 overflow-hidden">
                        <img
                          src={getProductImage(item)}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute right-2.5 top-2.5">
                          <StatusBadge status={item.published ? 'Published' : 'In Inventory'} />
                        </div>
                      </div>
                      <div className="p-4">
                        <span className="text-xs font-semibold text-emerald-700">{item.coconutType} • {item.grade}</span>
                        <h3 className="mt-1 text-base font-bold text-[#1E293B]">{item.name}</h3>
                        <p className="mt-1 text-xs text-[#64748B]">{item.description}</p>
                        <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-[#F5F8F5] p-2.5 text-xs">
                          <div><span className="text-[#64748B]">Price</span><p className="font-bold text-[#176B45]">{formatCurrency(item.sellingPrice)}/{item.unit}</p></div>
                          <div><span className="text-[#64748B]">GST</span><p className="font-semibold">{item.gstPercent}%</p></div>
                          <div><span className="text-[#64748B]">Available</span><p className={`font-bold ${avail > 0 ? 'text-[#1E293B]' : 'text-red-600'}`}>{formatNumber(avail)}</p></div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 px-4 pb-4">
                      <button onClick={() => togglePublish(item)} className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${item.published ? 'border border-slate-200 text-slate-700 hover:bg-slate-50' : 'bg-[#176B45] text-white hover:bg-[#125537]'}`}>
                        {item.published ? <><EyeOff className="h-3.5 w-3.5" /> Unpublish</> : <><Globe className="h-3.5 w-3.5" /> Publish</>}
                      </button>
                      <button onClick={() => { setIsNewProd(false); setEditProd({ ...item }); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50" title="Edit">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => setConfirmDeleteProd(item)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50" title="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'offers' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-[#1E293B]">1. Select Buyers & Stock Items</h3>
            <div>
              <p className="mb-1.5 text-xs font-medium text-[#64748B]">Buyers ({selectedBuyers.length} selected)</p>
              <div className="max-h-44 overflow-y-auto space-y-1 rounded-lg border border-slate-200 p-2">
                {db.buyers.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 rounded px-2 py-1 text-xs hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBuyers.includes(b.id)}
                      onChange={(e) =>
                        setSelectedBuyers((prev) => (e.target.checked ? [...prev, b.id] : prev.filter((x) => x !== b.id)))
                      }
                    />
                    <span className="font-medium">{b.businessName}</span>
                    <span className="text-[#64748B]">({b.mobile})</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-[#64748B]">Available Products ({selectedProducts.length} selected)</p>
              <div className="space-y-1 rounded-lg border border-slate-200 p-2">
                {db.catalogue.map((p) => {
                  const avail = getAvailableByProduct(p.coconutType, p.grade);
                  return (
                    <label key={p.id} className="flex items-center justify-between rounded px-2 py-1 text-xs hover:bg-slate-50 cursor-pointer">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedProducts.includes(p.id)}
                          onChange={(e) =>
                            setSelectedProducts((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)))
                          }
                        />
                        <span className="font-medium">{p.name}</span>
                      </span>
                      <span className="text-[#176B45] font-semibold">{formatNumber(avail)} {p.unit} @ {formatCurrency(p.sellingPrice)}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-[#1E293B] flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#176B45]" /> 2. WhatsApp Offer Preview
            </h3>
            <div className="rounded-xl border border-emerald-200 bg-[#EAF5ED]/60 p-4">
              <pre className="whitespace-pre-wrap font-sans text-xs text-[#1E293B]">
                {selectedBuyers.length > 0
                  ? buildOfferMessage(db.buyers.find((b) => b.id === selectedBuyers[0]))
                  : 'Select at least one buyer and one product to preview the predefined WhatsApp offer message.'}
              </pre>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Note: Local demo mode — messages are copied/logged locally or opened via wa.me; no external WhatsApp API delivery is claimed.
            </p>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleCopyAndLogOffer} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125537]">
                <Copy className="h-3.5 w-3.5" /> Copy & Log to History
              </button>
              {selectedBuyers.length === 1 && selectedProducts.length > 0 && (() => {
                const b = db.buyers.find((x) => x.id === selectedBuyers[0]);
                const cleanPhone = String(b?.mobile || '').replace(/\D/g, '');
                const url = `https://wa.me/91${cleanPhone.slice(-10)}?text=${encodeURIComponent(buildOfferMessage(b))}`;
                return (
                  <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#176B45] px-4 py-2 text-xs font-semibold text-[#176B45] hover:bg-[#EAF5ED]">
                    <ExternalLink className="h-3.5 w-3.5" /> Open in WhatsApp
                  </a>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {tab === 'messages' && (
        <DataTable columns={msgColumns} data={db.messageHistory} searchPlaceholder="Search recipient, channel..." searchKeys={['id', 'recipientName', 'channel', 'content']} />
      )}

      <Modal open={!!editProd} onClose={() => setEditProd(null)} title={isNewProd ? 'Add Catalogue Product' : 'Edit Catalogue Product'} size="sm">
        {editProd && (
          <form onSubmit={handleSaveProduct} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Product Name *</label>
              <input required value={editProd.name} onChange={(e) => setEditProd({ ...editProd, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            {isNewProd && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Type</label>
                  <select value={editProd.coconutType} onChange={(e) => setEditProd({ ...editProd, coconutType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs">
                    <option>Ripe Coconut</option><option>Tender Coconut</option><option>Kopparai</option><option>Husk</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Grade</label>
                  <input value={editProd.grade} onChange={(e) => setEditProd({ ...editProd, grade: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Unit</label>
                  <select value={editProd.unit} onChange={(e) => setEditProd({ ...editProd, unit: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs">
                    <option>KG</option><option>Number</option>
                  </select>
                </div>
              </div>
            )}
            <div className={`grid gap-3 ${isNewProd ? 'grid-cols-3' : 'grid-cols-2'}`}>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Selling Price (₹)</label>
                <input type="number" step="0.5" value={editProd.sellingPrice} onChange={(e) => setEditProd({ ...editProd, sellingPrice: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">GST %</label>
                <input type="number" value={editProd.gstPercent} onChange={(e) => setEditProd({ ...editProd, gstPercent: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              {isNewProd && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Opening Stock</label>
                  <input type="number" min="0" value={editProd.openingStock ?? 0} onChange={(e) => setEditProd({ ...editProd, openingStock: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Description</label>
              <textarea rows={2} value={editProd.description} onChange={(e) => setEditProd({ ...editProd, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">Product Image (Auto-matched or Upload Custom)</label>
              <div className="flex items-center gap-3">
                <img src={getProductImage(editProd)} alt="Preview" className="h-14 w-20 rounded-lg border border-slate-200 object-cover" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setEditProd((p) => ({ ...p, imageUrl: reader.result }));
                    reader.readAsDataURL(file);
                  }}
                  className="text-xs"
                />
              </div>
            </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editProd.published)}
                  onChange={(e) => setEditProd({ ...editProd, published: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500"
                />
                Publish to Buyer Portal Storefront
              </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditProd(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Save</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmDeleteProd}
        onClose={() => setConfirmDeleteProd(null)}
        title="Delete Product"
        message={`Remove "${confirmDeleteProd?.name}" from the product catalogue?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.CATALOGUE, confirmDeleteProd.id);
          toast.success('Product removed.');
        }}
      />
    </div>
  );
}
