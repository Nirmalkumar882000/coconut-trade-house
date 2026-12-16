/**
 * Centralized Business Calculations (F14-F28)
 */

/**
 * Available Stock = Received Stock - Reserved Stock - Sold Stock - Other Adjustments
 */
export function calcAvailableStock(record) {
  const received = Number(record.receivedQty ?? record.quantity ?? 0);
  const reserved = Number(record.reservedQty ?? 0);
  const sold = Number(record.soldQty ?? 0);
  const adjusted = Number(record.adjustedQty ?? 0);
  return Math.max(0, received - reserved - sold - adjusted);
}

/**
 * Calculate grade-wise purchase bill totals (F14, F15)
 */
export function calcPurchaseBillTotals(gradeLines = [], kopparai = null) {
  const gradeTotals = gradeLines.map((line) => {
    const count = Number(line.count || 0);
    const weightKg = Number(line.weightKg || 0);
    const pricePerKg = Number(line.pricePerKg || 0);
    const amount = weightKg * pricePerKg;
    return { ...line, count, weightKg, pricePerKg, amount };
  });

  const coconutCount = gradeTotals.reduce((s, l) => s + l.count, 0);
  const coconutWeight = gradeTotals.reduce((s, l) => s + l.weightKg, 0);
  const coconutAmount = gradeTotals.reduce((s, l) => s + l.amount, 0);

  const kopparaiWeight = Number(kopparai?.weightKg || 0);
  const kopparaiPrice = Number(kopparai?.pricePerKg || 0);
  const kopparaiAmount = kopparaiWeight * kopparaiPrice;

  return {
    gradeLines: gradeTotals,
    totalCount: coconutCount,
    totalWeightKg: coconutWeight,
    coconutAmount,
    kopparaiAmount,
    grossAmount: coconutAmount + kopparaiAmount,
  };
}

/**
 * Calculate deductions & net payable for Farm Owner (F18, F19)
 */
export function calcFarmOwnerNetPayable(grossAmount, charges = {}) {
  const {
    transportCharge = 0,
    deductTransport = false,
    pluckingCharge = 0,
    deductPlucking = false,
    huskRemovalCharge = 0,
    deductHuskRemoval = false,
    makamaiCharge = 0,
    deductMakamai = true,
    otherCharge = 0,
    deductOther = false,
  } = charges;

  const totalDeductions =
    (deductTransport ? Number(transportCharge) : 0) +
    (deductPlucking ? Number(pluckingCharge) : 0) +
    (deductHuskRemoval ? Number(huskRemovalCharge) : 0) +
    (deductMakamai ? Number(makamaiCharge) : 0) +
    (deductOther ? Number(otherCharge) : 0);

  const traderExpenses =
    (!deductTransport ? Number(transportCharge) : 0) +
    (!deductPlucking ? Number(pluckingCharge) : 0) +
    (!deductHuskRemoval ? Number(huskRemovalCharge) : 0) +
    (!deductMakamai ? Number(makamaiCharge) : 0) +
    (!deductOther ? Number(otherCharge) : 0);

  return {
    grossAmount: Number(grossAmount || 0),
    totalDeductions,
    traderExpenses,
    netPayable: Math.max(0, Number(grossAmount || 0) - totalDeductions),
  };
}

/**
 * Calculate Delivery Charge from configurable weight x distance slabs (F23)
 */
export function calcDeliveryChargeFromSlabs(weightKg, distanceKm, slabs = []) {
  const w = Number(weightKg || 0);
  const d = Number(distanceKm || 0);
  const match = slabs.find(
    (s) => w >= Number(s.minWeightKg) && w <= Number(s.maxWeightKg) && d >= Number(s.minDistanceKm) && d <= Number(s.maxDistanceKm)
  );
  if (!match) {
    return { matched: false, charge: 0, slab: null };
  }
  const charge = Number(match.baseCharge || 0) + Math.max(0, w - Number(match.minWeightKg)) * Number(match.perExtraKg || 0);
  return { matched: true, charge: Math.round(charge), slab: match };
}

/**
 * Calculate Sales Invoice totals with GST & Discount (F24)
 */
export function calcSalesInvoiceTotals(items = [], deliveryCharge = 0, discount = 0, isGstRegistered = true) {
  let subtotal = 0;
  let totalGst = 0;
  let totalWeightKg = 0;
  let totalQty = 0;

  const computedItems = items.map((item) => {
    const qty = Number(item.quantity || 0);
    const unitPrice = Number(item.unitPrice || 0);
    const lineSubtotal = qty * unitPrice;
    const gstRate = isGstRegistered ? Number(item.gstPercent || 0) : 0;
    const gstAmount = (lineSubtotal * gstRate) / 100;
    subtotal += lineSubtotal;
    totalGst += gstAmount;
    totalQty += qty;
    totalWeightKg += Number(item.weightKg || qty);
    return {
      ...item,
      quantity: qty,
      unitPrice,
      lineSubtotal,
      gstRate,
      gstAmount,
      lineTotal: lineSubtotal + gstAmount,
    };
  });

  const grandTotal = Math.max(0, subtotal + totalGst + Number(deliveryCharge || 0) - Number(discount || 0));

  return {
    items: computedItems,
    subtotal,
    totalGst,
    deliveryCharge: Number(deliveryCharge || 0),
    discount: Number(discount || 0),
    grandTotal,
    totalWeightKg,
    totalQty,
  };
}
