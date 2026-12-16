import React from 'react';
import { useSearchParams } from 'react-router-dom';
import FarmOwnerPaymentsPage from './FarmOwnerPaymentsPage';
import BuyerPaymentsPage from './BuyerPaymentsPage';
import LedgersPage from './LedgersPage';
import HrAndExpensesPage from '../hr/HrAndExpensesPage';

export default function FinanceHubPage() {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'farmer-pay';

  return (
    <div>
      {tab === 'farmer-pay' && <FarmOwnerPaymentsPage />}
      {tab === 'buyer-pay' && <BuyerPaymentsPage />}
      {tab === 'ledgers' && <LedgersPage />}
      {tab === 'hr' && <HrAndExpensesPage />}
    </div>
  );
}
