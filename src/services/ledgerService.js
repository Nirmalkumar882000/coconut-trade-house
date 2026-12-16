/**
 * Centralized Ledger & Profit/Loss Service (F28)
 */

export function computeSupplierLedgers(farmOwners = [], purchaseBills = [], supplierPayments = []) {
  return farmOwners.map((farmer) => {
    const bills = purchaseBills.filter((b) => b.farmerId === farmer.id);
    const payments = supplierPayments.filter((p) => p.farmerId === farmer.id);
    const totalGross = bills.reduce((s, b) => s + Number(b.grossAmount || 0), 0);
    const totalDeductions = bills.reduce((s, b) => s + Number(b.totalDeductions || 0), 0);
    const totalNetPayable = bills.reduce((s, b) => s + Number(b.netPayable || 0), 0);
    const totalPaid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const outstanding = Math.max(0, totalNetPayable - totalPaid);

    return {
      farmer,
      bills,
      payments,
      totalGross,
      totalDeductions,
      totalNetPayable,
      totalPaid,
      outstanding,
    };
  });
}

export function computeBuyerLedgers(buyers = [], salesInvoices = [], buyerPayments = []) {
  const today = new Date().toISOString().split('T')[0];

  return buyers.map((buyer) => {
    const invoices = salesInvoices.filter((inv) => inv.buyerId === buyer.id);
    const payments = buyerPayments.filter((p) => p.buyerId === buyer.id);

    const totalInvoiced = invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0);
    const totalPaid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const opening = Number(buyer.openingBalance || 0);
    const outstanding = Math.max(0, opening + totalInvoiced - totalPaid);

    const overdueInvoices = invoices.filter(
      (inv) => inv.paymentStatus !== 'Paid' && inv.dueDate && inv.dueDate < today
    );
    const isOverdue = overdueInvoices.length > 0;
    const creditLimit = Number(buyer.creditLimit || 0);
    const isOverLimit = creditLimit > 0 && outstanding >= creditLimit;

    return {
      buyer,
      invoices,
      payments,
      totalInvoiced,
      totalPaid,
      outstanding,
      overdueInvoices,
      isOverdue,
      isOverLimit,
      creditBlocked: isOverdue || isOverLimit,
    };
  });
}

/**
 * Profit & Loss (F28):
 * Gross Sales - Purchase Cost - Direct Charges (non-deducted trader costs) - Operating Expenses - Salary = Net Profit
 * Avoids double counting charges already deducted from farm owners.
 */
export function computeProfitAndLoss({
  salesInvoices = [],
  purchaseBills = [],
  expenses = [],
  salaryPayments = [],
  startDate = null,
  endDate = null,
}) {
  const inRange = (dateStr) => {
    if (!dateStr) return true;
    if (startDate && dateStr < startDate) return false;
    if (endDate && dateStr > endDate) return false;
    return true;
  };

  const filteredInvoices = salesInvoices.filter((i) => inRange(i.date));
  const filteredBills = purchaseBills.filter((b) => inRange(b.date));
  const filteredExpenses = expenses.filter((e) => inRange(e.date));
  const filteredSalaries = salaryPayments.filter((s) => s.status === 'Paid' && inRange(s.date));

  const grossSales = filteredInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0);
  const purchaseCost = filteredBills.reduce((s, b) => s + Number(b.netPayable || 0), 0);

  // Direct Charges borne by Trader (charges NOT deducted from farm owner, plus deducted charges are already outside netPayable)
  const directCharges = filteredBills.reduce((s, b) => {
    const c = b.charges || {};
    const traderPart =
      (!c.deductTransport ? Number(c.transportCharge || 0) : 0) +
      (!c.deductPlucking ? Number(c.pluckingCharge || 0) : 0) +
      (!c.deductHuskRemoval ? Number(c.huskRemovalCharge || 0) : 0) +
      (!c.deductMakamai ? Number(c.makamaiCharge || 0) : 0) +
      (!c.deductOther ? Number(c.otherCharge || 0) : 0);
    return s + traderPart;
  }, 0);

  const operatingExpenses = filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const salaryCost = filteredSalaries.reduce((s, p) => s + Number(p.paidAmount || 0), 0);

  const netProfit = grossSales - purchaseCost - directCharges - operatingExpenses - salaryCost;

  return {
    grossSales,
    purchaseCost,
    directCharges,
    operatingExpenses,
    salaryCost,
    netProfit,
    invoiceCount: filteredInvoices.length,
    billCount: filteredBills.length,
  };
}
