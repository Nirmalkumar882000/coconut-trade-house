import { STORAGE_KEYS, getCollection, saveCollection, addRecord } from './storageService';
import { calcAvailableStock } from '../utils/calculations';
import { generateSequentialCode, todayDate, nowISO } from '../utils/generators';

/**
 * Synchronous Inventory & Reservation Service (F18, F22, F24)
 * Guarantees no negative inventory and prevents two buyers from reserving the same stock.
 */

export function expireOldReservations() {
  const reservations = getCollection(STORAGE_KEYS.RESERVATIONS);
  const inventory = getCollection(STORAGE_KEYS.INVENTORY);
  const now = new Date();
  let changed = false;

  const updatedReservations = reservations.map((res) => {
    if (res.status === 'Active' && res.expiresAt && new Date(res.expiresAt) < now) {
      changed = true;
      const stk = inventory.find((s) => s.id === res.stockId);
      if (stk) {
        stk.reservedQty = Math.max(0, Number(stk.reservedQty || 0) - Number(res.qty || 0));
      }
      return { ...res, status: 'Expired' };
    }
    return res;
  });

  if (changed) {
    saveCollection(STORAGE_KEYS.RESERVATIONS, updatedReservations);
    saveCollection(STORAGE_KEYS.INVENTORY, inventory);
  }
  return changed;
}

function matchesStockItem(s, itemType, grade) {
  const sItem = (s.item || s.category || '').trim().toLowerCase();
  const sGrade = (s.grade || '').trim().toLowerCase();
  return sItem === (itemType || '').trim().toLowerCase() && sGrade === (grade || '').trim().toLowerCase();
}

export function getAvailableByProduct(itemType, grade) {
  const inventory = getCollection(STORAGE_KEYS.INVENTORY);
  return inventory
    .filter((s) => matchesStockItem(s, itemType, grade))
    .reduce((sum, s) => sum + calcAvailableStock(s), 0);
}

export function reserveStockForOrder({ orderId, buyerId, items, expiryHours = 24 }) {
  expireOldReservations();
  const inventory = getCollection(STORAGE_KEYS.INVENTORY);
  const reservations = getCollection(STORAGE_KEYS.RESERVATIONS);
  const movements = getCollection(STORAGE_KEYS.STOCK_MOVEMENTS);

  const newReservations = [];
  const newMovements = [];
  const expiresAt = new Date(Date.now() + expiryHours * 3600 * 1000).toISOString();

  // First pass: validate total availability synchronously
  for (const line of items) {
    let needed = Number(line.quantity || 0);
    const matching = inventory.filter(
      (s) =>
        (line.stockId ? s.id === line.stockId : matchesStockItem(s, line.coconutType, line.grade)) &&
        calcAvailableStock(s) > 0
    );
    const totalAvail = matching.reduce((sum, s) => sum + calcAvailableStock(s), 0);
    if (totalAvail < needed) {
      return {
        ok: false,
        error: `Insufficient stock for ${line.productName || line.grade}. Requested: ${needed}, Available: ${totalAvail}`,
      };
    }
  }

  // Second pass: allocate & reserve
  for (const line of items) {
    let remaining = Number(line.quantity || 0);
    const matching = inventory.filter(
      (s) =>
        (line.stockId ? s.id === line.stockId : matchesStockItem(s, line.coconutType, line.grade)) &&
        calcAvailableStock(s) > 0
    );

    for (const stk of matching) {
      if (remaining <= 0) break;
      const avail = calcAvailableStock(stk);
      const take = Math.min(avail, remaining);
      stk.reservedQty = Number(stk.reservedQty || 0) + take;
      remaining -= take;

      const resId = generateSequentialCode('RES', [...reservations, ...newReservations]);
      newReservations.push({
        id: resId,
        orderId,
        stockId: stk.id,
        buyerId,
        qty: take,
        status: 'Active',
        createdAt: nowISO(),
        expiresAt,
      });

      const movId = generateSequentialCode('MOV', [...movements, ...newMovements]);
      newMovements.push({
        id: movId,
        stockId: stk.id,
        type: 'Reservation',
        qty: take,
        reference: orderId,
        date: todayDate(),
        notes: `Reserved for Order ${orderId}`,
      });
    }
  }

  saveCollection(STORAGE_KEYS.INVENTORY, inventory);
  saveCollection(STORAGE_KEYS.RESERVATIONS, [...newReservations, ...reservations]);
  saveCollection(STORAGE_KEYS.STOCK_MOVEMENTS, [...newMovements, ...movements]);
  return { ok: true, reservations: newReservations };
}

export function releaseOrderReservation(orderId, reason = 'Payment Expired / Cancelled') {
  const inventory = getCollection(STORAGE_KEYS.INVENTORY);
  const reservations = getCollection(STORAGE_KEYS.RESERVATIONS);
  const movements = getCollection(STORAGE_KEYS.STOCK_MOVEMENTS);
  const newMovements = [];
  let changed = false;

  const updatedReservations = reservations.map((r) => {
    if (r.orderId === orderId && r.status === 'Active') {
      changed = true;
      const stk = inventory.find((s) => s.id === r.stockId);
      if (stk) {
        stk.reservedQty = Math.max(0, Number(stk.reservedQty || 0) - Number(r.qty || 0));
      }
      newMovements.push({
        id: generateSequentialCode('MOV', [...movements, ...newMovements]),
        stockId: r.stockId,
        type: 'Reservation Released',
        qty: r.qty,
        reference: orderId,
        date: todayDate(),
        notes: reason,
      });
      return { ...r, status: 'Released' };
    }
    return r;
  });

  if (changed) {
    saveCollection(STORAGE_KEYS.INVENTORY, inventory);
    saveCollection(STORAGE_KEYS.RESERVATIONS, updatedReservations);
    saveCollection(STORAGE_KEYS.STOCK_MOVEMENTS, [...newMovements, ...movements]);
  }
  return changed;
}

export function deductStockForSale({ invoiceId, orderId = null, items }) {
  const inventory = getCollection(STORAGE_KEYS.INVENTORY);
  const reservations = getCollection(STORAGE_KEYS.RESERVATIONS);
  const movements = getCollection(STORAGE_KEYS.STOCK_MOVEMENTS);
  const newMovements = [];

  // If converting a reserved order, release its reservation first into soldQty
  if (orderId) {
    const orderRes = reservations.filter((r) => r.orderId === orderId && r.status === 'Active');
    if (orderRes.length > 0) {
      orderRes.forEach((r) => {
        const stk = inventory.find((s) => s.id === r.stockId);
        if (stk) {
          stk.reservedQty = Math.max(0, Number(stk.reservedQty || 0) - Number(r.qty || 0));
          stk.soldQty = Number(stk.soldQty || 0) + Number(r.qty || 0);
          newMovements.push({
            id: generateSequentialCode('MOV', [...movements, ...newMovements]),
            stockId: stk.id,
            type: 'Stock Out',
            qty: r.qty,
            reference: invoiceId,
            date: todayDate(),
            notes: `Invoiced from Reservation ${r.id}`,
          });
        }
        r.status = 'Fulfilled';
      });
      saveCollection(STORAGE_KEYS.INVENTORY, inventory);
      saveCollection(STORAGE_KEYS.RESERVATIONS, reservations);
      saveCollection(STORAGE_KEYS.STOCK_MOVEMENTS, [...newMovements, ...movements]);
      return { ok: true };
    }
  }

  // Direct sale: validate availability
  for (const line of items) {
    const needed = Number(line.quantity || 0);
    const matching = inventory.filter((s) =>
      line.stockId ? s.id === line.stockId : s.item === line.coconutType && s.grade === line.grade
    );
    const totalAvail = matching.reduce((sum, s) => sum + calcAvailableStock(s), 0);
    if (totalAvail < needed) {
      return {
        ok: false,
        error: `Insufficient available stock for ${line.productName || line.grade}. Requested: ${needed}, Available: ${totalAvail}`,
      };
    }
  }

  for (const line of items) {
    let remaining = Number(line.quantity || 0);
    const matching = inventory.filter((s) =>
      line.stockId ? s.id === line.stockId : s.item === line.coconutType && s.grade === line.grade
    );
    for (const stk of matching) {
      if (remaining <= 0) break;
      const avail = calcAvailableStock(stk);
      if (avail <= 0) continue;
      const take = Math.min(avail, remaining);
      stk.soldQty = Number(stk.soldQty || 0) + take;
      remaining -= take;
      newMovements.push({
        id: generateSequentialCode('MOV', [...movements, ...newMovements]),
        stockId: stk.id,
        type: 'Stock Out',
        qty: take,
        reference: invoiceId,
        date: todayDate(),
        notes: `Direct Sale ${invoiceId}`,
      });
    }
  }

  saveCollection(STORAGE_KEYS.INVENTORY, inventory);
  saveCollection(STORAGE_KEYS.STOCK_MOVEMENTS, [...newMovements, ...movements]);
  return { ok: true };
}

export function adjustStock({ stockId, type, qty, notes }) {
  const inventory = getCollection(STORAGE_KEYS.INVENTORY);
  const stk = inventory.find((s) => s.id === stockId);
  if (!stk) return { ok: false, error: 'Stock record not found.' };

  const nQty = Number(qty || 0);
  if (nQty <= 0) return { ok: false, error: 'Quantity must be positive.' };

  if (type === 'Stock Adjustment') {
    const avail = calcAvailableStock(stk);
    if (nQty > avail) {
      return { ok: false, error: `Cannot adjust ${nQty}; only ${avail} available.` };
    }
    stk.adjustedQty = Number(stk.adjustedQty || 0) + nQty;
  } else if (type === 'Stock In') {
    stk.receivedQty = Number(stk.receivedQty || 0) + nQty;
  }

  saveCollection(STORAGE_KEYS.INVENTORY, inventory);
  const movements = getCollection(STORAGE_KEYS.STOCK_MOVEMENTS);
  addRecord(STORAGE_KEYS.STOCK_MOVEMENTS, {
    id: generateSequentialCode('MOV', movements),
    stockId,
    type,
    qty: nQty,
    reference: 'MANUAL',
    date: todayDate(),
    notes: notes || type,
  });
  return { ok: true };
}
