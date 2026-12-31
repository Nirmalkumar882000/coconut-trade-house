import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Truck, Scale, FileText, Printer, Copy, PackagePlus, Ship, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { calcPurchaseBillTotals, calcFarmOwnerNetPayable } from '../../utils/calculations';
import { generateSequentialCode, formatCurrency, formatDate, formatNumber, todayDate } from '../../utils/generators';

export default function ProcurementPage({ initialTab = 'ripe' }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || initialTab;
  const [ripeModal, setRipeModal] = useState(null); // harvestRequest
  const [tenderModal, setTenderModal] = useState(null); // { mode: 'deal'|'receive', req }
  const [viewBill, setViewBill] = useState(null);
  const [confirmDeleteBill, setConfirmDeleteBill] = useState(null);

  // Ripe Collection + Weighing + Bill state
  const [ripeForm, setRipeForm] = useState({
    vehicleId: db.vehicles[0]?.id || '',
    collectionDate: todayDate(),
    huskCollected: true,
    huskQty: 0,
    transportCharge: 1200,
    hasKopparai: false,
    kopparaiWeight: 0,
    kopparaiPrice: db.settings?.kopparaiDefaultRatePerKg || 98,
    farmerAccepted: true,
    gradeLines: [],
  });

  // Tender Deal & Receive state
  const [tenderForm, setTenderForm] = useState({});

  const getFarmer = (id) => db.farmOwners.find((f) => f.id === id);
  const getFarm = (id) => db.farms.find((f) => f.id === id);

  const readyForCollection = db.harvestRequests.filter(
    (r) => r.coconutType === 'Ripe Coconut' && r.status === 'Ready for Collection'
  );
  const tenderRequests = db.harvestRequests.filter(
    (r) => r.coconutType === 'Tender Coconut' && ['Plucked', 'Tender Cargo Booked'].includes(r.status)
  );

  const openRipeProcurement = (req) => {
    const existingBill = db.purchaseBills.find((b) => b.harvestRequestId === req.id);
    if (existingBill) {
      toast.error(`Purchase Bill ${existingBill.id} already exists for ${req.id}!`);
      return;
    }
    const grades = db.settings?.coconutGrades || [];
    const veh = db.vehicles[0];
    setRipeForm({
      vehicleId: veh?.id || '',
      collectionDate: todayDate(),
      huskCollected: true,
      huskQty: req.harvestedQty || req.expectedQty || 0,
      transportCharge: veh?.perTripCharge || 1200,
      hasKopparai: false,
      kopparaiWeight: 0,
      kopparaiPrice: db.settings?.kopparaiDefaultRatePerKg || 98,
      farmerAccepted: true,
      gradeLines: grades.slice(0, 3).map((g, idx) => ({
        grade: g.name,
        count: idx === 0 ? Math.round((req.harvestedQty || 1000) * 0.5) : idx === 1 ? Math.round((req.harvestedQty || 1000) * 0.35) : Math.round((req.harvestedQty || 1000) * 0.15),
        weightKg: idx === 0 ? 600 : idx === 1 ? 350 : 120,
        pricePerKg: g.defaultPurchaseRatePerKg,
      })),
    });
    setRipeModal(req);
  };

  const updateGradeLine = (idx, field, val) => {
    setRipeForm((prev) => {
      const next = [...prev.gradeLines];
      next[idx] = { ...next[idx], [field]: Number(val || 0) };
      return { ...prev, gradeLines: next };
    });
  };

  const handleSaveRipeBill = (e) => {
    e.preventDefault();
    const req = ripeModal;
    if (!ripeForm.farmerAccepted) {
      toast.error('Farm owner must accept the price before generating the Purchase Bill (Decision F15-3).');
      return;
    }
    const duplicate = db.purchaseBills.find((b) => b.harvestRequestId === req.id);
    if (duplicate) {
      toast.error(`Duplicate prevented: ${duplicate.id} already billed.`);
      return;
    }

    const totals = calcPurchaseBillTotals(
      ripeForm.gradeLines,
      ripeForm.hasKopparai ? { weightKg: ripeForm.kopparaiWeight, pricePerKg: ripeForm.kopparaiPrice } : null
    );

    const charges = {
      transportCharge: Number(ripeForm.transportCharge || 0),
      deductTransport: false,
      pluckingCharge: Number(req.pluckerCharge || 0),
      deductPlucking: false,
      huskRemovalCharge: Number(req.huskRemovalCharge || 0),
      deductHuskRemoval: false,
      makamaiCharge: 0,
      deductMakamai: false,
      otherCharge: 0,
      deductOther: false,
    };

    const payableCalc = calcFarmOwnerNetPayable(totals.grossAmount, charges);
    const billId = generateSequentialCode('PB', db.purchaseBills);

    const newBill = {
      id: billId,
      harvestRequestId: req.id,
      farmerId: req.farmerId,
      farmId: req.farmId,
      date: ripeForm.collectionDate,
      coconutType: 'Ripe Coconut',
      gradeLines: totals.gradeLines,
      kopparai: ripeForm.hasKopparai
        ? { weightKg: Number(ripeForm.kopparaiWeight), pricePerKg: Number(ripeForm.kopparaiPrice), amount: totals.kopparaiAmount }
        : { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: ripeForm.huskCollected ? Number(ripeForm.huskQty || 0) : 0,
      grossAmount: totals.grossAmount,
      charges,
      totalDeductions: payableCalc.totalDeductions,
      netPayable: payableCalc.netPayable,
      amountPaid: 0,
      paymentStatus: 'Farm Owner Payable',
      farmerAccepted: true,
    };

    createItem(STORAGE_KEYS.PURCHASE_BILLS, newBill);
    createItem(STORAGE_KEYS.COLLECTIONS, {
      id: generateSequentialCode('COL', db.collections),
      harvestRequestId: req.id,
      farmerId: req.farmerId,
      farmId: req.farmId,
      vehicleId: ripeForm.vehicleId,
      collectionDate: ripeForm.collectionDate,
      huskCollected: ripeForm.huskCollected,
      transportCharge: Number(ripeForm.transportCharge || 0),
    });

    // Auto-receive into Inventory (F18) & sync to Buyer Portal Catalogue
    const createdStocks = [...db.inventory];
    const createdCatalogue = [...db.catalogue];
    const ensureCat = (itemType, grade, unit, rate) => {
      const existing = createdCatalogue.find(
        (c) =>
          (c.coconutType || '').trim().toLowerCase() === itemType.toLowerCase() &&
          (c.grade || '').trim().toLowerCase() === grade.toLowerCase()
      );
      if (existing) {
        if (!existing.published) editItem(STORAGE_KEYS.CATALOGUE, existing.id, { published: true });
        return;
      }
      const catId = generateSequentialCode('CAT', createdCatalogue);
      const newCat = {
        id: catId,
        name: `${itemType} - ${grade}`,
        coconutType: itemType,
        grade,
        unit,
        sellingPrice: Math.round(Number(rate || 35) * 1.15),
        gstPercent: 0,
        published: true,
        description: `Fresh ${itemType} (${grade}) from procurement`,
        imageBg: 'bg-emerald-100',
      };
      createdCatalogue.push(newCat);
      createItem(STORAGE_KEYS.CATALOGUE, newCat);
    };

    totals.gradeLines.forEach((gl) => {
      if (gl.weightKg > 0) {
        const stkId = generateSequentialCode('STK', createdStocks);
        const stk = {
          id: stkId,
          item: 'Ripe Coconut',
          grade: gl.grade,
          unit: 'KG',
          receivedQty: gl.weightKg,
          weightKg: gl.weightKg,
          reservedQty: 0,
          soldQty: 0,
          adjustedQty: 0,
          purchaseDate: ripeForm.collectionDate,
          farmerId: req.farmerId,
          purchaseBillId: billId,
          purchaseCost: gl.amount,
          transportCharge: 0,
          labourCharge: 0,
          makamai: 0,
          otherCharges: 0,
          totalCost: gl.amount,
          status: 'Published',
        };
        createdStocks.push(stk);
        createItem(STORAGE_KEYS.INVENTORY, stk);
        ensureCat('Ripe Coconut', gl.grade, 'KG', gl.pricePerKg);
      }
    });
    if (ripeForm.hasKopparai && Number(ripeForm.kopparaiWeight) > 0) {
      const stkId = generateSequentialCode('STK', createdStocks);
      const stk = {
        id: stkId,
        item: 'Kopparai',
        grade: 'Kopparai',
        unit: 'KG',
        receivedQty: Number(ripeForm.kopparaiWeight),
        weightKg: Number(ripeForm.kopparaiWeight),
        reservedQty: 0,
        soldQty: 0,
        adjustedQty: 0,
        purchaseDate: ripeForm.collectionDate,
        farmerId: req.farmerId,
        purchaseBillId: billId,
        purchaseCost: totals.kopparaiAmount,
        transportCharge: 0,
        labourCharge: 0,
        makamai: 0,
        otherCharges: 0,
        totalCost: totals.kopparaiAmount,
        status: 'Published',
      };
      createdStocks.push(stk);
      createItem(STORAGE_KEYS.INVENTORY, stk);
      ensureCat('Kopparai', 'Kopparai', 'KG', ripeForm.kopparaiPricePerKg);
    }
    if (ripeForm.huskCollected && Number(ripeForm.huskQty) > 0) {
      const stkId = generateSequentialCode('STK', createdStocks);
      const stk = {
        id: stkId,
        item: 'Husk',
        grade: 'Standard',
        unit: 'Number',
        receivedQty: Number(ripeForm.huskQty),
        weightKg: Math.round(Number(ripeForm.huskQty) * 0.5),
        reservedQty: 0,
        soldQty: 0,
        adjustedQty: 0,
        purchaseDate: ripeForm.collectionDate,
        farmerId: req.farmerId,
        purchaseBillId: billId,
        purchaseCost: 0,
        transportCharge: 0,
        labourCharge: 0,
        makamai: 0,
        otherCharges: 0,
        totalCost: 0,
        status: 'Published',
      };
      createdStocks.push(stk);
      createItem(STORAGE_KEYS.INVENTORY, stk);
      ensureCat('Husk', 'Standard', 'Number', 3.5);
    }

    editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, { status: 'Billed' });
    toast.success(`Purchase Bill ${billId} generated & stock received into Inventory (F18)!`);
    setRipeModal(null);
    setViewBill(newBill);
  };

  const openTenderAction = (mode, req) => {
    setTenderModal({ mode, req });
    if (mode === 'deal') {
      const defQty = req.harvestedQty || req.expectedQty || 0;
      setTenderForm({
        agreedQty: defQty,
        agreedWeightKg: defQty,
        pricePerKg: db.settings?.tenderDefaultRatePerKg || 26,
        cargoBookingNo: `VCG-${Math.floor(1000 + Math.random() * 9000)}`,
        cargoDetails: 'Velaan Cargo Express',
        bookingDate: todayDate(),
        cargoCharge: 1400,
        expectedDeliveryDate: todayDate(),
      });
    } else {
      const deal = req.tenderDeal || {};
      const defWeight = deal.agreedWeightKg || deal.agreedQty || req.harvestedQty || 0;
      setTenderForm({
        agreedQty: deal.agreedQty || req.harvestedQty || 0,
        agreedWeightKg: defWeight,
        receivedQty: deal.agreedQty || req.harvestedQty || 0,
        receivedWeightKg: defWeight,
        pricePerKg: deal.pricePerKg || deal.pricePerNut || 26,
        cargoCharge: deal.cargoCharge || 1400,
        diffReason: '',
      });
    }
  };

  const handleTenderSubmit = (e) => {
    e.preventDefault();
    const { mode, req } = tenderModal;
    if (mode === 'deal') {
      const agreedQty = Number(tenderForm.agreedQty || 0);
      const agreedWeightKg = Number(tenderForm.agreedWeightKg || 0);
      const pricePerKg = Number(tenderForm.pricePerKg || 0);
      const cargoCharge = Number(tenderForm.cargoCharge || 0);
      const goodsTotal = agreedWeightKg * pricePerKg;
      editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
        status: 'Tender Cargo Booked',
        tenderDeal: {
          ...tenderForm,
          agreedQty,
          agreedWeightKg,
          pricePerKg,
          totalAgreed: goodsTotal,
          totalCargoPrice: goodsTotal + cargoCharge,
          cargoCharge,
        },
      });
      toast.success(`Velaan Cargo booked (${tenderForm.cargoBookingNo}) for ${req.id}.`);
      setTenderModal(null);
    } else {
      const receivedQty = Number(tenderForm.receivedQty || 0);
      const receivedWeightKg = Number(tenderForm.receivedWeightKg || receivedQty);
      const agreedWeightKg = Number(tenderForm.agreedWeightKg || tenderForm.agreedQty || 0);
      const diffQty = receivedWeightKg - agreedWeightKg;
      if (diffQty !== 0 && !tenderForm.diffReason?.trim()) {
        toast.error('Please enter a reason for the received weight/quantity difference (F17).');
        return;
      }
      const pricePerKg = Number(tenderForm.pricePerKg || 0);
      const grossAmount = receivedWeightKg * pricePerKg;
      const cfg = db.settings?.chargeConfig || {};
      const makamaiAmt = Math.round((grossAmount * Number(cfg.makamai?.defaultPercent || 1.5)) / 100);
      const charges = {
        transportCharge: Number(tenderForm.cargoCharge || 0),
        deductTransport: false,
        pluckingCharge: Number(req.pluckerCharge || 0),
        deductPlucking: false,
        huskRemovalCharge: 0,
        deductHuskRemoval: false,
        makamaiCharge: 0,
        deductMakamai: false,
        otherCharge: 0,
        deductOther: false,
      };
      const payableCalc = calcFarmOwnerNetPayable(grossAmount, charges);
      const billId = generateSequentialCode('PB', db.purchaseBills);

      const newBill = {
        id: billId,
        harvestRequestId: req.id,
        farmerId: req.farmerId,
        farmId: req.farmId,
        date: todayDate(),
        coconutType: 'Tender Coconut',
        gradeLines: [{ grade: 'Tender', count: receivedQty, weightKg: receivedWeightKg, pricePerKg, amount: grossAmount }],
        kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
        huskQty: 0,
        grossAmount,
        charges,
        totalDeductions: payableCalc.totalDeductions,
        netPayable: payableCalc.netPayable,
        amountPaid: 0,
        paymentStatus: 'Farm Owner Payable',
        farmerAccepted: true,
      };

      createItem(STORAGE_KEYS.PURCHASE_BILLS, newBill);
      createItem(STORAGE_KEYS.INVENTORY, {
        id: generateSequentialCode('STK', db.inventory),
        item: 'Tender Coconut',
        grade: 'Tender',
        unit: 'Number',
        receivedQty,
        weightKg: receivedQty,
        reservedQty: 0,
        soldQty: 0,
        adjustedQty: 0,
        purchaseDate: todayDate(),
        farmerId: req.farmerId,
        purchaseBillId: billId,
        purchaseCost: grossAmount,
        transportCharge: Number(tenderForm.cargoCharge || 0),
        labourCharge: Number(req.pluckerCharge || 0),
        makamai: makamaiAmt,
        otherCharges: 0,
        totalCost: grossAmount,
        status: 'Published',
      });
      const existingTenderCat = db.catalogue.find(
        (c) => (c.coconutType || '').toLowerCase() === 'tender coconut' && (c.grade || '').toLowerCase() === 'tender'
      );
      if (!existingTenderCat) {
        createItem(STORAGE_KEYS.CATALOGUE, {
          id: generateSequentialCode('CAT', db.catalogue),
          name: 'Fresh Green Tender Coconut',
          coconutType: 'Tender Coconut',
          grade: 'Tender',
          unit: 'Number',
          sellingPrice: Math.round(Number(tenderForm.actualPrice || 26) * 1.2),
          gstPercent: 0,
          published: true,
          description: 'Fresh Tender Coconut from procurement',
          imageBg: 'bg-emerald-100',
        });
      } else if (!existingTenderCat.published) {
        editItem(STORAGE_KEYS.CATALOGUE, existingTenderCat.id, { published: true });
      }
      editItem(STORAGE_KEYS.HARVEST_REQUESTS, req.id, {
        status: 'Billed',
        tenderDeal: { ...req.tenderDeal, receivedQty, diffQty, diffReason: tenderForm.diffReason },
      });
      toast.success(`Tender coconuts received! Bill ${billId} & Inventory created.`);
      setTenderModal(null);
      setViewBill(newBill);
    }
  };

  const billColumns = [
    { key: 'id', label: 'Bill No', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'farmerId', label: 'Farm Owner', render: (r) => getFarmer(r.farmerId)?.name },
    { key: 'coconutType', label: 'Type' },
    { key: 'grossAmount', label: 'Gross', align: 'right', render: (r) => formatCurrency(r.grossAmount) },
    { key: 'netPayable', label: 'Net Payable', align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.netPayable)}</span> },
    { key: 'paymentStatus', label: 'Payment', render: (r) => <StatusBadge status={r.paymentStatus} /> },
    {
      key: 'actions',
      label: 'Bill',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => setViewBill(r)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50">
            <FileText className="h-3.5 w-3.5" /> View / Print
          </button>
          <button onClick={() => setConfirmDeleteBill(r)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete Bill">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const liveTotals = calcPurchaseBillTotals(
    ripeForm.gradeLines,
    ripeForm.hasKopparai ? { weightKg: ripeForm.kopparaiWeight, pricePerKg: ripeForm.kopparaiPrice } : null
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          tab === 'ripe'
            ? 'Procurement — Ripe Collection & Weighing (F13–F15)'
            : tab === 'tender'
            ? 'Procurement — Tender Deal & Cargo (F16–F17)'
            : 'Procurement — Purchase Bills (F15)'
        }
        description="Collect ripe coconuts, weigh by grade & kopparai, book Velaan Cargo for tender coconuts, and issue purchase bills."
        breadcrumbs={[{ label: 'Procurement' }, { label: tab === 'ripe' ? 'Ripe Collection' : tab === 'tender' ? 'Tender Cargo' : 'Purchase Bills' }]}
      />

      {tab === 'ripe' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {readyForCollection.length === 0 ? (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-[#64748B]">
              No ripe coconut lots are currently in "Ready for Collection" status. Complete Husk Removal (F12) first.
            </div>
          ) : (
            readyForCollection.map((req) => (
              <div key={req.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#176B45]">{req.id}</span>
                  <StatusBadge status={req.status} />
                </div>
                <div>
                  <p className="font-semibold text-[#1E293B]">{getFarmer(req.farmerId)?.name}</p>
                  <p className="text-xs text-[#64748B]">{getFarm(req.farmId)?.farmName} • {formatNumber(req.harvestedQty)} nuts</p>
                </div>
                <button
                  onClick={() => openRipeProcurement(req)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125537]"
                >
                  <Scale className="h-4 w-4" /> Collect, Weigh & Generate Bill
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'tender' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tenderRequests.length === 0 ? (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-[#64748B]">
              No tender coconut lots awaiting cargo booking or receiving.
            </div>
          ) : (
            tenderRequests.map((req) => (
              <div key={req.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#176B45]">{req.id}</span>
                  <StatusBadge status={req.status} />
                </div>
                <div>
                  <p className="font-semibold text-[#1E293B]">{getFarmer(req.farmerId)?.name}</p>
                  <p className="text-xs text-[#64748B]">{getFarm(req.farmId)?.farmName} • {formatNumber(req.harvestedQty)} nuts</p>
                  {req.tenderDeal?.cargoBookingNo && (
                    <p className="mt-1 text-xs font-medium text-cyan-700">
                      Cargo: {req.tenderDeal.cargoBookingNo} • ₹{req.tenderDeal.pricePerKg || req.tenderDeal.pricePerNut}/KG
                      {req.tenderDeal.totalCargoPrice ? ` • Total ${formatCurrency(req.tenderDeal.totalCargoPrice)}` : ''}
                    </p>
                  )}
                </div>
                {req.status === 'Plucked' ? (
                  <button onClick={() => openTenderAction('deal', req)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white">
                    <Ship className="h-4 w-4" /> Confirm Deal & Book Velaan Cargo
                  </button>
                ) : (
                  <button onClick={() => openTenderAction('receive', req)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-700 px-4 py-2 text-xs font-semibold text-white">
                    <PackagePlus className="h-4 w-4" /> Receive Cargo & Generate Bill
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'bills' && (
        <DataTable
          columns={billColumns}
          data={db.purchaseBills}
          searchPlaceholder="Search bill no, coconut type..."
          searchKeys={['id', 'harvestRequestId', 'coconutType', 'paymentStatus']}
        />
      )}

      {/* Ripe Collection + Weighing + Bill Modal */}
      <Modal open={!!ripeModal} onClose={() => setRipeModal(null)} title={`F13–F15: Collect, Weigh & Bill (${ripeModal?.id})`} size="xl">
        {ripeModal && (
          <form onSubmit={handleSaveRipeBill} className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F5F8F5] p-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Vehicle & Driver (F13)</label>
                <select
                  value={ripeForm.vehicleId}
                  onChange={(e) => {
                    const v = db.vehicles.find((x) => x.id === e.target.value);
                    setRipeForm({ ...ripeForm, vehicleId: e.target.value, transportCharge: v?.perTripCharge || 0 });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  {db.vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleNumber} ({v.driverName})</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Collection Date</label>
                <input type="date" value={ripeForm.collectionDate} onChange={(e) => setRipeForm({ ...ripeForm, collectionDate: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">Transport Charge (₹)</label>
                <input type="number" value={ripeForm.transportCharge} onChange={(e) => setRipeForm({ ...ripeForm, transportCharge: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div className="flex items-end gap-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[#1E293B]">
                  <input type="checkbox" checked={ripeForm.huskCollected} onChange={(e) => setRipeForm({ ...ripeForm, huskCollected: e.target.checked })} />
                  Collect Husk?
                </label>
                {ripeForm.huskCollected && (
                  <input type="number" value={ripeForm.huskQty} onChange={(e) => setRipeForm({ ...ripeForm, huskQty: e.target.value })} placeholder="Husk Qty" className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs" />
                )}
              </div>
            </div>

            {/* F14 Grade Weighing Table */}
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase text-[#64748B]">Grade-wise Count, Weight & Pricing (F14)</h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[#64748B]">
                    <tr>
                      <th className="p-2.5">Grade</th>
                      <th className="p-2.5">Coconut Count</th>
                      <th className="p-2.5">Weight (KG)</th>
                      <th className="p-2.5">Price / KG (₹)</th>
                      <th className="p-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ripeForm.gradeLines.map((gl, idx) => (
                      <tr key={gl.grade}>
                        <td className="p-2.5 font-semibold">{gl.grade}</td>
                        <td className="p-2"><input type="number" value={gl.count} onChange={(e) => updateGradeLine(idx, 'count', e.target.value)} className="w-24 rounded border border-slate-200 px-2 py-1" /></td>
                        <td className="p-2"><input type="number" value={gl.weightKg} onChange={(e) => updateGradeLine(idx, 'weightKg', e.target.value)} className="w-24 rounded border border-slate-200 px-2 py-1" /></td>
                        <td className="p-2"><input type="number" value={gl.pricePerKg} onChange={(e) => updateGradeLine(idx, 'pricePerKg', e.target.value)} className="w-24 rounded border border-slate-200 px-2 py-1" /></td>
                        <td className="p-2.5 text-right font-semibold">{formatCurrency(gl.weightKg * gl.pricePerKg)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Optional Kopparai */}
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 p-3 text-xs">
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={ripeForm.hasKopparai} onChange={(e) => setRipeForm({ ...ripeForm, hasKopparai: e.target.checked })} />
                Include Kopparai (Copra)?
              </label>
              {ripeForm.hasKopparai && (
                <>
                  <input type="number" placeholder="Weight KG" value={ripeForm.kopparaiWeight} onChange={(e) => setRipeForm({ ...ripeForm, kopparaiWeight: e.target.value })} className="w-28 rounded border border-slate-200 px-2 py-1" />
                  <input type="number" placeholder="Price/KG" value={ripeForm.kopparaiPrice} onChange={(e) => setRipeForm({ ...ripeForm, kopparaiPrice: e.target.value })} className="w-28 rounded border border-slate-200 px-2 py-1" />
                  <span className="font-semibold text-[#176B45]">Kopparai Total: {formatCurrency(liveTotals.kopparaiAmount)}</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#EAF5ED] p-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#176B45]">
                <input type="checkbox" checked={ripeForm.farmerAccepted} onChange={(e) => setRipeForm({ ...ripeForm, farmerAccepted: e.target.checked })} />
                Farm Owner Accepted Grade & Price (F15)
              </label>
              <div className="text-right">
                <p className="text-xs text-[#64748B]">Gross Purchase Amount ({liveTotals.totalCount} nuts / {liveTotals.totalWeightKg} kg)</p>
                <p className="text-lg font-bold text-[#176B45]">{formatCurrency(liveTotals.grossAmount)}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRipeModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Generate Purchase Bill & Receive Stock</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Tender Deal / Receive Modal */}
      <Modal
        open={!!tenderModal}
        onClose={() => setTenderModal(null)}
        title={tenderModal?.mode === 'deal' ? `F16: Tender Deal & Velaan Cargo (${tenderModal.req.id})` : `F17: Receive Tender Coconut (${tenderModal?.req?.id})`}
        size="md"
      >
        {tenderModal && (
          <form onSubmit={handleTenderSubmit} className="space-y-4">
            {tenderModal.mode === 'deal' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Agreed Qty (Nuts)</label>
                    <input type="number" required value={tenderForm.agreedQty} onChange={(e) => setTenderForm({ ...tenderForm, agreedQty: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Agreed Weight (KG) *</label>
                    <input type="number" min="1" required value={tenderForm.agreedWeightKg} onChange={(e) => setTenderForm({ ...tenderForm, agreedWeightKg: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Price Per KG (₹) *</label>
                    <input type="number" min="0" step="0.5" required value={tenderForm.pricePerKg} onChange={(e) => setTenderForm({ ...tenderForm, pricePerKg: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Cargo Booking No</label>
                    <input required value={tenderForm.cargoBookingNo} onChange={(e) => setTenderForm({ ...tenderForm, cargoBookingNo: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Cargo Charge (₹)</label>
                    <input type="number" min="0" value={tenderForm.cargoCharge} onChange={(e) => setTenderForm({ ...tenderForm, cargoCharge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Cargo Details</label>
                    <input value={tenderForm.cargoDetails} onChange={(e) => setTenderForm({ ...tenderForm, cargoDetails: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Goods Value ({formatNumber(Number(tenderForm.agreedWeightKg || 0))} KG × {formatCurrency(Number(tenderForm.pricePerKg || 0))}/KG)</span>
                    <span className="font-mono font-semibold text-slate-800">{formatCurrency(Number(tenderForm.agreedWeightKg || 0) * Number(tenderForm.pricePerKg || 0))}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Cargo Charge</span>
                    <span className="font-mono font-semibold text-slate-800">{formatCurrency(Number(tenderForm.cargoCharge || 0))}</span>
                  </div>
                  <div className="flex justify-between border-t border-emerald-200 pt-1.5 text-sm font-bold text-[#176B45]">
                    <span>Total Cargo Price</span>
                    <span className="font-mono">{formatCurrency(Number(tenderForm.agreedWeightKg || 0) * Number(tenderForm.pricePerKg || 0) + Number(tenderForm.cargoCharge || 0))}</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Agreed Weight (KG)</label>
                    <input type="number" disabled value={tenderForm.agreedWeightKg} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Received Weight (KG) *</label>
                    <input type="number" required value={tenderForm.receivedWeightKg} onChange={(e) => setTenderForm({ ...tenderForm, receivedWeightKg: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Received Qty (Nuts)</label>
                    <input type="number" required value={tenderForm.receivedQty} onChange={(e) => setTenderForm({ ...tenderForm, receivedQty: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">Price Per KG (₹)</label>
                    <input type="number" step="0.5" required value={tenderForm.pricePerKg} onChange={(e) => setTenderForm({ ...tenderForm, pricePerKg: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                </div>
                {Number(tenderForm.receivedWeightKg) !== Number(tenderForm.agreedWeightKg) && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-red-600">Difference Reason (Required) *</label>
                    <input required value={tenderForm.diffReason} onChange={(e) => setTenderForm({ ...tenderForm, diffReason: e.target.value })} placeholder="e.g. Damaged in transit" className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm" />
                  </div>
                )}
              </>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setTenderModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Confirm</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Purchase Bill Modal (F15) */}
      <Modal
        open={!!viewBill}
        onClose={() => setViewBill(null)}
        title={`Purchase Bill ${viewBill?.id || ''}`}
        size="lg"
        footer={
          viewBill && (
            <>
              <button
                onClick={() => {
                  const summary = `Purchase Bill ${viewBill.id} | Farmer: ${getFarmer(viewBill.farmerId)?.name} | Gross: ${formatCurrency(viewBill.grossAmount)} | Net Payable: ${formatCurrency(viewBill.netPayable)}`;
                  navigator.clipboard?.writeText(summary);
                  toast.success('Bill summary copied to clipboard.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Summary
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Save PDF
              </button>
            </>
          )
        }
      >
        {viewBill && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#176B45]">{db.traderProfile?.businessName}</h3>
                <p className="text-[#64748B]">{db.traderProfile?.address}</p>
                {db.traderProfile?.gstRegistered && <p className="text-[#64748B]">GSTIN: {db.traderProfile?.gstNumber}</p>}
              </div>
              <div className="text-right">
                <p className="font-bold text-sm">PURCHASE BILL: {viewBill.id}</p>
                <p>Date: {formatDate(viewBill.date)}</p>
                <p>Harvest Ref: {viewBill.harvestRequestId}</p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-3">
              <p className="font-semibold text-[#1E293B]">Farm Owner: {getFarmer(viewBill.farmerId)?.name} ({viewBill.farmerId})</p>
              <p className="text-[#64748B]">Farm: {getFarm(viewBill.farmId)?.farmName} • Mobile: {getFarmer(viewBill.farmerId)?.mobile}</p>
            </div>

            <table className="w-full border border-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr><th className="p-2">Grade / Item</th><th className="p-2 text-right">Count</th><th className="p-2 text-right">Weight (KG)</th><th className="p-2 text-right">Rate</th><th className="p-2 text-right">Amount</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {viewBill.gradeLines.map((gl, i) => (
                  <tr key={i}><td className="p-2 font-medium">{gl.grade}</td><td className="p-2 text-right">{formatNumber(gl.count)}</td><td className="p-2 text-right">{formatNumber(gl.weightKg)}</td><td className="p-2 text-right">{formatCurrency(gl.pricePerKg)}</td><td className="p-2 text-right font-semibold">{formatCurrency(gl.amount)}</td></tr>
                ))}
                {viewBill.kopparai?.weightKg > 0 && (
                  <tr><td className="p-2 font-medium">Kopparai (Copra)</td><td className="p-2 text-right">-</td><td className="p-2 text-right">{viewBill.kopparai.weightKg}</td><td className="p-2 text-right">{formatCurrency(viewBill.kopparai.pricePerKg)}</td><td className="p-2 text-right font-semibold">{formatCurrency(viewBill.kopparai.amount)}</td></tr>
                )}
              </tbody>
            </table>

            <div className="flex justify-end">
              <div className="w-64 space-y-1 text-right">
                <p>Gross Amount: <span className="font-semibold">{formatCurrency(viewBill.grossAmount)}</span></p>
                <p className="border-t border-slate-200 pt-1 text-sm font-bold text-[#176B45]">Net Payable: {formatCurrency(viewBill.netPayable)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={!!confirmDeleteBill}
        onClose={() => setConfirmDeleteBill(null)}
        title="Delete Purchase Bill"
        message={`Delete purchase bill ${confirmDeleteBill?.id}?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.PURCHASE_BILLS, confirmDeleteBill.id);
          toast.success(`Purchase bill ${confirmDeleteBill.id} deleted.`);
        }}
      />
    </div>
  );
}
