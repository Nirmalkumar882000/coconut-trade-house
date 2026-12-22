import { STORAGE_KEYS } from '../services/storageService';
import { createSeedData } from './seedData';

/**
 * Clean workspace baseline: clears dummy transactional records
 * (requests, bills, inventory lots, orders, invoices, payments, expenses)
 * while retaining default Master & Setup data (Trader Profile, Farm Owners,
 * Farms, Buyers, Workers, Vehicles, Employees, Catalogue, and Settings).
 */
export function createEmptyInitialData() {
  const seed = createSeedData();
  return {
    [STORAGE_KEYS.TRADER_PROFILE]: seed[STORAGE_KEYS.TRADER_PROFILE],
    [STORAGE_KEYS.SETTINGS]: seed[STORAGE_KEYS.SETTINGS],
    [STORAGE_KEYS.FARM_OWNERS]: seed[STORAGE_KEYS.FARM_OWNERS],
    [STORAGE_KEYS.FARMS]: seed[STORAGE_KEYS.FARMS],
    [STORAGE_KEYS.BUYERS]: seed[STORAGE_KEYS.BUYERS],
    [STORAGE_KEYS.WORKERS]: seed[STORAGE_KEYS.WORKERS],
    [STORAGE_KEYS.VEHICLES]: seed[STORAGE_KEYS.VEHICLES],
    [STORAGE_KEYS.EMPLOYEES]: seed[STORAGE_KEYS.EMPLOYEES],
    [STORAGE_KEYS.CATALOGUE]: seed[STORAGE_KEYS.CATALOGUE],
    [STORAGE_KEYS.HARVEST_REQUESTS]: [],
    [STORAGE_KEYS.HARVEST_PLANS]: [],
    [STORAGE_KEYS.COLLECTIONS]: [],
    [STORAGE_KEYS.PURCHASE_BILLS]: [],
    [STORAGE_KEYS.INVENTORY]: [],
    [STORAGE_KEYS.STOCK_MOVEMENTS]: [],
    [STORAGE_KEYS.RESERVATIONS]: [],
    [STORAGE_KEYS.ORDERS]: [],
    [STORAGE_KEYS.SALES_INVOICES]: [],
    [STORAGE_KEYS.DELIVERIES]: [],
    [STORAGE_KEYS.SUPPLIER_PAYMENTS]: [],
    [STORAGE_KEYS.BUYER_PAYMENTS]: [],
    [STORAGE_KEYS.ATTENDANCE]: [],
    [STORAGE_KEYS.SALARY_PAYMENTS]: [],
    [STORAGE_KEYS.EXPENSES]: [],
    [STORAGE_KEYS.MESSAGE_HISTORY]: [],
  };
}
