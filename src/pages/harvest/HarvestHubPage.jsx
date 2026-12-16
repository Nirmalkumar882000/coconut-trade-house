import React from 'react';
import { useSearchParams } from 'react-router-dom';
import HarvestRequestsPage from './HarvestRequestsPage';
import DailyHarvestPlanPage from './DailyHarvestPlanPage';
import HuskRemovalPage from './HuskRemovalPage';

export default function HarvestHubPage() {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'requests';

  return (
    <div>
      {tab === 'requests' && <HarvestRequestsPage />}
      {tab === 'daily' && <DailyHarvestPlanPage />}
      {tab === 'husk' && <HuskRemovalPage />}
    </div>
  );
}
