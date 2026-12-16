export const PERMISSION_OPTIONS = [
  { key: 'all', label: 'Full Owner Access', group: 'Admin' },
  { key: 'harvest', label: 'Harvest Requests & Daily Plan (F05–F10)', group: 'Field Ops' },
  { key: 'pluckers', label: 'Pluckers & Farm Masters (F02–F03)', group: 'Field Ops' },
  { key: 'husk_removal', label: 'Husk Removers & Removal (F11–F12)', group: 'Field Ops' },
  { key: 'collection', label: 'Vehicle Collection & Weighing (F13–F14, F16–F17)', group: 'Procurement' },
  { key: 'bills', label: 'Purchase Bills (F15)', group: 'Procurement' },
  { key: 'inventory', label: 'Inventory & Warehouse (F18)', group: 'Stock & Sales' },
  { key: 'invoices', label: 'Catalogue, Orders & Invoices (F20–F24)', group: 'Stock & Sales' },
  { key: 'deliveries', label: 'Delivery & POD Tracking (F25)', group: 'Stock & Sales' },
  { key: 'payments', label: 'Farm Owner & Buyer Payments (F19, F26)', group: 'Finance & HR' },
  { key: 'ledgers', label: 'Supplier, Buyer & Trader Ledgers (F28)', group: 'Finance & HR' },
  { key: 'attendance', label: 'Employee Attendance (F27)', group: 'Finance & HR' },
  { key: 'expenses', label: 'Business Expenses & Salary (F27)', group: 'Finance & HR' },
  { key: 'reports', label: 'Analytics & P&L Reports (F28)', group: 'Reports' },
  { key: 'edit_settings', label: 'Business & System Settings', group: 'Admin' },
];

export const DEFAULT_ROLE_PERMISSIONS = {
  Owner: ['all', 'approve_payments', 'approve_salary', 'edit_settings', 'override_price'],
  'Field Supervisor': ['harvest', 'pluckers', 'husk_removal', 'collection', 'attendance'],
  Accounts: ['bills', 'invoices', 'payments', 'ledgers', 'expenses', 'reports'],
  Driver: ['collection', 'deliveries'],
};

// Maps each sidebar submenu to the permission keys that grant access to it.
export const SUBMENU_PERMISSION_MAP = {
  dashboard: {
    overview: [], // Always accessible to any logged-in role
  },
  masters: {
    farmers: ['harvest', 'pluckers', 'bills'],
    farms: ['harvest', 'pluckers'],
    buyers: ['invoices', 'payments', 'ledgers'],
    pluckers: ['pluckers', 'harvest'],
    husk: ['husk_removal'],
    vehicles: ['collection', 'deliveries'],
  },
  harvest: {
    requests: ['harvest'],
    daily: ['harvest'],
    husk: ['husk_removal'],
  },
  procurement: {
    ripe: ['collection'],
    tender: ['collection'],
    bills: ['bills'],
  },
  inventory: {
    overview: ['inventory', 'invoices'],
    ripe: ['inventory', 'invoices'],
    tender: ['inventory', 'invoices'],
    kopparai: ['inventory', 'invoices'],
    husk: ['inventory', 'invoices'],
    movements: ['inventory', 'invoices'],
    reservations: ['inventory', 'invoices'],
  },
  sales: {
    catalogue: ['invoices'],
    orders: ['invoices'],
    direct: ['invoices'],
    delivery: ['deliveries'],
    offers: ['invoices'],
  },
  finance: {
    'farmer-pay': ['payments'],
    'buyer-pay': ['payments'],
    ledgers: ['ledgers', 'payments'],
    hr: ['attendance', 'expenses'],
  },
  reports: {
    pnl: ['reports'],
    harvest: ['reports'],
    procurement: ['reports'],
    inventory: ['reports'],
    sales: ['reports'],
    payments: ['reports'],
  },
  settings: {
    business: ['edit_settings'],
    charges: ['edit_settings'],
    grades: ['edit_settings'],
    slabs: ['edit_settings'],
    roles: ['edit_settings'],
    backup: ['edit_settings'],
  },
};

export function getRolePermissions(db, roleName) {
  const active = roleName || db?.traderProfile?.activeRole || 'Owner';
  const configured = (db?.settings?.userRoles || []).find((r) => r.name === active);
  if (configured?.permissions) return configured.permissions;
  return DEFAULT_ROLE_PERMISSIONS[active] || DEFAULT_ROLE_PERMISSIONS.Owner;
}

export function canAccessSubmenu(permissions, moduleId, submenuId) {
  if (!permissions || permissions.includes('all')) return true;
  const required = SUBMENU_PERMISSION_MAP[moduleId]?.[submenuId];
  if (!required || required.length === 0) return true;
  return required.some((perm) => permissions.includes(perm));
}

export function filterModulesByPermissions(modules, permissions) {
  if (!permissions || permissions.includes('all')) return modules;
  return modules
    .map((mod) => {
      const allowedSubmenus = mod.submenus.filter((sub) =>
        canAccessSubmenu(permissions, mod.id, sub.id)
      );
      if (allowedSubmenus.length === 0) return null;
      return {
        ...mod,
        to: allowedSubmenus[0].to,
        submenus: allowedSubmenus,
      };
    })
    .filter(Boolean);
}

export function mapDesignationToRole(designation, userRoles = []) {
  const d = (designation || '').toLowerCase();
  const exact = userRoles.find((r) => r.name.toLowerCase() === d);
  if (exact) return exact.name;
  if (d.includes('driver')) return 'Driver';
  if (d.includes('account') || d.includes('billing') || d.includes('finance')) return 'Accounts';
  if (d.includes('supervisor') || d.includes('procurement') || d.includes('plucker') || d.includes('husk') || d.includes('grader')) {
    return 'Field Supervisor';
  }
  return 'Field Supervisor';
}
