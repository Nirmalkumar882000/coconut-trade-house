import React from 'react';

const STATUS_STYLES = {
  // Success / Active / Paid
  Active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Present: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Farm Owner Paid': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Buyer Paid': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Billed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Accepted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Harvest Confirmed': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Ready for Collection': 'bg-emerald-50 text-emerald-800 border-emerald-200',

  // Warning / Pending / Reserved
  Pending: 'bg-amber-50 text-amber-800 border-amber-300',
  'Pending Payment': 'bg-amber-50 text-amber-800 border-amber-300',
  'Pending Verification': 'bg-sky-50 text-sky-800 border-sky-200',
  Verified: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Restocked & Notified': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Ready to Dispatch': 'bg-amber-50 text-amber-800 border-amber-300',
  Reserved: 'bg-amber-50 text-amber-800 border-amber-300',
  Busy: 'bg-amber-50 text-amber-800 border-amber-300',
  Plucked: 'bg-amber-50 text-amber-800 border-amber-300',
  'Half Day': 'bg-amber-50 text-amber-800 border-amber-300',
  'Husk Removal Pending': 'bg-amber-50 text-amber-800 border-amber-300',
  'Farm Owner Payable': 'bg-amber-50 text-amber-800 border-amber-300',
  'Farm Owner Part Paid': 'bg-amber-50 text-amber-800 border-amber-300',
  'Buyer Part Paid': 'bg-amber-50 text-amber-800 border-amber-300',
  'Part paid': 'bg-amber-50 text-amber-800 border-amber-300',

  // Danger / Reject / Overdue
  Declined: 'bg-rose-50 text-rose-700 border-rose-200',
  Absent: 'bg-rose-50 text-rose-700 border-rose-200',
  'On Leave': 'bg-rose-50 text-rose-700 border-rose-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  'Credit blocked': 'bg-rose-50 text-rose-700 border-rose-200',
  'Buyer Outstanding': 'bg-rose-50 text-rose-700 border-rose-200',
  'Stock Shortage Request': 'bg-rose-50 text-rose-700 border-rose-200',

  // Info / Planned / Dispatched
  New: 'bg-sky-50 text-sky-800 border-sky-200',
  Planned: 'bg-sky-50 text-sky-800 border-sky-200',
  Invoiced: 'bg-sky-50 text-sky-800 border-sky-200',
  Dispatched: 'bg-sky-50 text-sky-800 border-sky-200',
  Leave: 'bg-sky-50 text-sky-800 border-sky-200',
  'Husk Removal Planned': 'bg-sky-50 text-sky-800 border-sky-200',
  'Tender Cargo Booked': 'bg-sky-50 text-sky-800 border-sky-200',

  // Neutral
  'In Inventory': 'bg-slate-100 text-slate-700 border-slate-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  'Phone Only': 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cls}`}>
      {status || '-'}
    </span>
  );
}
