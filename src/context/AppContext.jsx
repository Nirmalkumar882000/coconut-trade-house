import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  STORAGE_KEYS,
  isInitialized,
  initializeDatabase,
  safeGet,
  safeSet,
  getCollection,
  saveCollection,
  addRecord,
  updateRecord,
  deleteRecord,
  exportAllData,
  importAllData,
  clearAllData,
} from '../services/storageService';
import { createSeedData } from '../data/seedData';
import { createEmptyInitialData } from '../data/emptyData';
import { expireOldReservations } from '../services/inventoryService';
import { LANG_STORAGE_KEY, translate } from '../utils/i18n';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const [lang, setLangState] = useState(() => localStorage.getItem(LANG_STORAGE_KEY) || 'en');

  const setLang = (nextLang) => {
    const val = nextLang === 'ta' ? 'ta' : 'en';
    localStorage.setItem(LANG_STORAGE_KEY, val);
    setLangState(val);
  };

  const toggleLang = () => setLang(lang === 'en' ? 'ta' : 'en');
  const t = useCallback((key, fallback) => translate(lang, key, fallback), [lang]);

  const [db, setDb] = useState(() => {
    if (!isInitialized()) {
      initializeDatabase(createSeedData());
    }
    expireOldReservations();
    return loadAllFromStorage();
  });

  function loadAllFromStorage() {
    const rawBills = getCollection(STORAGE_KEYS.PURCHASE_BILLS);
    let billsChanged = false;
    const purchaseBills = rawBills.map((b) => {
      const gross = Number(b.grossAmount || 0);
      if (Number(b.totalDeductions || 0) !== 0 || Number(b.netPayable || 0) !== gross) {
        billsChanged = true;
        return {
          ...b,
          totalDeductions: 0,
          netPayable: gross,
          amountPaid: b.paymentStatus === 'Farm Owner Paid' ? gross : Number(b.amountPaid || 0),
        };
      }
      return b;
    });
    if (billsChanged) {
      saveCollection(STORAGE_KEYS.PURCHASE_BILLS, purchaseBills);
    }

    return {
      traderProfile: safeGet(STORAGE_KEYS.TRADER_PROFILE, {}),
      settings: safeGet(STORAGE_KEYS.SETTINGS, {}),
      farmOwners: getCollection(STORAGE_KEYS.FARM_OWNERS),
      farms: getCollection(STORAGE_KEYS.FARMS),
      buyers: getCollection(STORAGE_KEYS.BUYERS),
      workers: getCollection(STORAGE_KEYS.WORKERS),
      vehicles: getCollection(STORAGE_KEYS.VEHICLES),
      harvestRequests: getCollection(STORAGE_KEYS.HARVEST_REQUESTS),
      harvestPlans: getCollection(STORAGE_KEYS.HARVEST_PLANS),
      collections: getCollection(STORAGE_KEYS.COLLECTIONS),
      purchaseBills,
      inventory: getCollection(STORAGE_KEYS.INVENTORY),
      stockMovements: getCollection(STORAGE_KEYS.STOCK_MOVEMENTS),
      reservations: getCollection(STORAGE_KEYS.RESERVATIONS),
      catalogue: getCollection(STORAGE_KEYS.CATALOGUE),
      orders: getCollection(STORAGE_KEYS.ORDERS),
      salesInvoices: getCollection(STORAGE_KEYS.SALES_INVOICES),
      deliveries: getCollection(STORAGE_KEYS.DELIVERIES),
      supplierPayments: getCollection(STORAGE_KEYS.SUPPLIER_PAYMENTS),
      buyerPayments: getCollection(STORAGE_KEYS.BUYER_PAYMENTS),
      employees: getCollection(STORAGE_KEYS.EMPLOYEES),
      attendance: getCollection(STORAGE_KEYS.ATTENDANCE),
      salaryPayments: getCollection(STORAGE_KEYS.SALARY_PAYMENTS),
      expenses: getCollection(STORAGE_KEYS.EXPENSES),
      messageHistory: getCollection(STORAGE_KEYS.MESSAGE_HISTORY),
    };
  }

  useEffect(() => {
    expireOldReservations();
    setDb(loadAllFromStorage());
  }, [tick]);

  useEffect(() => {
    const handleSync = (e) => {
      if (!e || !e.key || e.key.startsWith('vela_')) {
        refresh();
      }
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  const updateTraderProfile = (patch) => {
    const updated = { ...db.traderProfile, ...patch };
    safeSet(STORAGE_KEYS.TRADER_PROFILE, updated);
    refresh();
    return updated;
  };

  const updateSettings = (patch) => {
    const updated = { ...db.settings, ...patch };
    safeSet(STORAGE_KEYS.SETTINGS, updated);
    refresh();
    return updated;
  };

  const createItem = (key, item) => {
    const res = addRecord(key, item);
    refresh();
    return res;
  };

  const editItem = (key, id, patch, idField = 'id') => {
    const res = updateRecord(key, id, patch, idField);
    refresh();
    return res;
  };

  const removeItem = (key, id, idField = 'id') => {
    deleteRecord(key, id, idField);
    refresh();
  };

  const replaceCollection = (key, items) => {
    saveCollection(key, items);
    refresh();
  };

  const resetDemoData = () => {
    clearAllData();
    initializeDatabase(createSeedData());
    refresh();
  };

  const clearToEmptyWorkspace = () => {
    clearAllData();
    initializeDatabase(createEmptyInitialData());
    refresh();
  };

  const importBackup = (jsonPayload) => {
    importAllData(jsonPayload);
    refresh();
  };

  const exportBackup = () => exportAllData();

  return (
    <AppContext.Provider
      value={{
        db,
        lang,
        setLang,
        toggleLang,
        t,
        refresh,
        updateTraderProfile,
        updateSettings,
        createItem,
        editItem,
        removeItem,
        replaceCollection,
        resetDemoData,
        clearToEmptyWorkspace,
        importBackup,
        exportBackup,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
