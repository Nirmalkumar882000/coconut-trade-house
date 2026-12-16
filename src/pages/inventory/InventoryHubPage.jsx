import React from 'react';
import { useSearchParams } from 'react-router-dom';
import InventoryPage from './InventoryPage';

export default function InventoryHubPage() {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'overview';

  return <InventoryPage key={tab} mode={tab} />;
}
