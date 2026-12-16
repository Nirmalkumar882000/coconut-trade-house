import React from 'react';
import { useSearchParams } from 'react-router-dom';
import FarmOwnersPage from './FarmOwnersPage';
import FarmsPage from './FarmsPage';
import BuyersPage from './BuyersPage';
import WorkersPage from './WorkersPage';
import VehiclesPage from './VehiclesPage';

export default function MastersHubPage() {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'farmers';

  return (
    <div>
      {tab === 'farmers' && <FarmOwnersPage />}
      {tab === 'farms' && <FarmsPage />}
      {tab === 'buyers' && <BuyersPage />}
      {tab === 'pluckers' && <WorkersPage key="ccp" workerType="CCP" />}
      {tab === 'husk' && <WorkersPage key="cch" workerType="CCH" />}
      {tab === 'vehicles' && <VehiclesPage />}
    </div>
  );
}
