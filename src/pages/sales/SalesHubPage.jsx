import React from 'react';
import { useSearchParams } from 'react-router-dom';
import CatalogueAndOffersPage from './CatalogueAndOffersPage';
import BuyerPortalAndOrdersPage from './BuyerPortalAndOrdersPage';
import DirectSaleAndInvoicesPage from './DirectSaleAndInvoicesPage';
import DeliveryManagementPage from '../delivery/DeliveryManagementPage';

export default function SalesHubPage() {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'catalogue';

  return (
    <div>
      {tab === 'catalogue' && <CatalogueAndOffersPage key="s-cat" initialTab="catalogue" />}
      {tab === 'orders' && <BuyerPortalAndOrdersPage key="s-ord" initialTab="orders" />}
      {tab === 'direct' && <DirectSaleAndInvoicesPage key="s-dir" initialTab="direct" />}
      {tab === 'delivery' && <DeliveryManagementPage />}
      {tab === 'offers' && <CatalogueAndOffersPage key="s-off" initialTab="offers" />}
    </div>
  );
}
