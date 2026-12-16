/**
 * Centralized LocalStorage Architecture for Velaan Bay Coconut Trader ERP
 * Handles versioning, safe JSON parsing, CRUD, backup/restore, and reset.
 */

export const SCHEMA_VERSION = '1.0.0';

export const STORAGE_KEYS = {
  SCHEMA_VERSION: 'vela_schema_version',
  TRADER_PROFILE: 'vela_trader_profile',
  FARM_OWNERS: 'vela_farm_owners',
  FARMS: 'vela_farms',
  BUYERS: 'vela_buyers',
  WORKERS: 'vela_workers',
  VEHICLES: 'vela_vehicles',
  HARVEST_REQUESTS: 'vela_harvest_requests',
  HARVEST_PLANS: 'vela_harvest_plans',
  COLLECTIONS: 'vela_collections',
  PURCHASE_BILLS: 'vela_purchase_bills',
  INVENTORY: 'vela_inventory',
  STOCK_MOVEMENTS: 'vela_stock_movements',
  RESERVATIONS: 'vela_reservations',
  CATALOGUE: 'vela_catalogue',
  ORDERS: 'vela_orders',
  SALES_INVOICES: 'vela_sales_invoices',
  DELIVERIES: 'vela_deliveries',
  SUPPLIER_PAYMENTS: 'vela_supplier_payments',
  BUYER_PAYMENTS: 'vela_buyer_payments',
  EMPLOYEES: 'vela_employees',
  ATTENDANCE: 'vela_attendance',
  SALARY_PAYMENTS: 'vela_salary_payments',
  EXPENSES: 'vela_expenses',
  MESSAGE_HISTORY: 'vela_message_history',
  SETTINGS: 'vela_settings',
};

export function safeGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[StorageService] Corrupted key "${key}", returning fallback.`, err);
    return fallback;
  }
}

export function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`[StorageService] Failed to save "${key}"`, err);
    return false;
  }
}

export function getCollection(key) {
  const data = safeGet(key, []);
  return Array.isArray(data) ? data : [];
}

export function saveCollection(key, items) {
  return safeSet(key, Array.isArray(items) ? items : []);
}

export function addRecord(key, record) {
  const list = getCollection(key);
  const now = new Date().toISOString();
  const item = {
    ...record,
    createdAt: record.createdAt || now,
    updatedAt: now,
  };
  const updated = [item, ...list];
  saveCollection(key, updated);
  return item;
}

export function updateRecord(key, id, patch, idField = 'id') {
  const list = getCollection(key);
  const now = new Date().toISOString();
  let updatedItem = null;
  const updated = list.map((item) => {
    if (item[idField] === id) {
      updatedItem = { ...item, ...patch, updatedAt: now };
      return updatedItem;
    }
    return item;
  });
  saveCollection(key, updated);
  return updatedItem;
}

export function deleteRecord(key, id, idField = 'id') {
  const list = getCollection(key);
  const updated = list.filter((item) => item[idField] !== id);
  saveCollection(key, updated);
  return updated;
}

export function isInitialized() {
  return Boolean(localStorage.getItem(STORAGE_KEYS.SCHEMA_VERSION));
}

export function initializeDatabase(seedData) {
  Object.entries(seedData).forEach(([key, value]) => {
    safeSet(key, value);
  });
  safeSet(STORAGE_KEYS.SCHEMA_VERSION, SCHEMA_VERSION);
}

export function exportAllData() {
  const dump = {
    exportedAt: new Date().toISOString(),
    schemaVersion: SCHEMA_VERSION,
    data: {},
  };
  Object.values(STORAGE_KEYS).forEach((key) => {
    if (key !== STORAGE_KEYS.SCHEMA_VERSION) {
      dump.data[key] = safeGet(key, null);
    }
  });
  return dump;
}

export function importAllData(jsonPayload) {
  if (!jsonPayload || typeof jsonPayload !== 'object' || !jsonPayload.data) {
    throw new Error('Invalid backup file format. Expected { schemaVersion, data }.');
  }
  const validKeys = new Set(Object.values(STORAGE_KEYS));
  Object.entries(jsonPayload.data).forEach(([key, value]) => {
    if (validKeys.has(key) && value !== null && value !== undefined) {
      safeSet(key, value);
    }
  });
  safeSet(STORAGE_KEYS.SCHEMA_VERSION, SCHEMA_VERSION);
  return true;
}

export function clearAllData() {
  Object.values(STORAGE_KEYS).forEach((key) => {
    localStorage.removeItem(key);
  });
}
