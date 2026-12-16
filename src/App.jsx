import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppProvider } from './context/AppContext';

// Trader ERP Layout & Consolidated Hub Pages
import AppLayout from './layouts/AppLayout';
import Dashboard from './pages/Dashboard';
import MastersHubPage from './pages/masters/MastersHubPage';
import HarvestHubPage from './pages/harvest/HarvestHubPage';
import ProcurementPage from './pages/procurement/ProcurementPage';
import InventoryHubPage from './pages/inventory/InventoryHubPage';
import SalesHubPage from './pages/sales/SalesHubPage';
import FinanceHubPage from './pages/finance/FinanceHubPage';
import ReportsPage from './pages/reports/ReportsPage';
import SettingsPage from './pages/settings/SettingsPage';

// Separate Buyer Portal Layout & Pages
import BuyerLayout from './layouts/BuyerLayout';
import BuyerPortalHome from './pages/buyer-portal/BuyerPortalHome';
import BuyerProductsPage from './pages/buyer-portal/BuyerProductsPage';
import BuyerCartPage from './pages/buyer-portal/BuyerCartPage';
import BuyerOrdersPage from './pages/buyer-portal/BuyerOrdersPage';
import BuyerPaymentsHistoryPage from './pages/buyer-portal/BuyerPaymentsHistoryPage';
import BuyerProfilePage from './pages/buyer-portal/BuyerProfilePage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          {/* Trader / Admin ERP */}
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="masters" element={<MastersHubPage />} />
            <Route path="harvest" element={<HarvestHubPage />} />
            <Route path="procurement" element={<ProcurementPage />} />
            <Route path="inventory" element={<InventoryHubPage />} />
            <Route path="sales" element={<SalesHubPage />} />
            <Route path="finance" element={<FinanceHubPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Completely Separate Buyer Portal */}
          <Route path="/buyer-portal" element={<BuyerLayout />}>
            <Route index element={<BuyerPortalHome />} />
            <Route path="products" element={<BuyerProductsPage />} />
            <Route path="products/:id" element={<BuyerProductsPage />} />
            <Route path="cart" element={<BuyerCartPage />} />
            <Route path="orders" element={<BuyerOrdersPage />} />
            <Route path="payments" element={<BuyerPaymentsHistoryPage />} />
            <Route path="profile" element={<BuyerProfilePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
