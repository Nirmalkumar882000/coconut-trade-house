import React, { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { generateSequentialCode, formatCurrency, formatDate, todayDate } from '../../utils/generators';

export default function HrAndExpensesPage({ initialTab = 'employees' }) {
  const { db, createItem, editItem, removeItem } = useApp();
  const [tab, setTab] = useState(initialTab);
  const [attDate, setAttDate] = useState(todayDate());

  // Employee Modal
  const [empModal, setEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({ name: '', mobile: '', designation: 'Field Supervisor', joiningDate: todayDate(), salaryType: 'Daily', rate: 800, status: 'Active' });
  const [confirmDelEmp, setConfirmDelEmp] = useState(null);

  // Salary Modal
  const [salModal, setSalModal] = useState(false);
  const [salForm, setSalForm] = useState({ employeeId: db.employees[0]?.id || '', period: 'Current Week', daysPresent: 6, mode: 'Cash', approved: true });

  // Expense Modal
  const [expModal, setExpModal] = useState(false);
  const [editingExp, setEditingExp] = useState(null);
  const [expForm, setExpForm] = useState({ date: todayDate(), category: 'Fuel', description: '', amount: '', paidMode: 'Cash', reference: '' });
  const [confirmDelExp, setConfirmDelExp] = useState(null);

  const handleSaveEmp = (e) => {
    e.preventDefault();
    const payload = { ...empForm, rate: Number(empForm.rate || 0) };
    if (editingEmp) {
      editItem(STORAGE_KEYS.EMPLOYEES, editingEmp.id, payload);
      toast.success('Employee updated.');
    } else {
      const id = generateSequentialCode('EMP', db.employees);
      createItem(STORAGE_KEYS.EMPLOYEES, { ...payload, id });
      toast.success(`Employee ${id} added.`);
    }
    setEmpModal(false);
  };

  const markAttendance = (empId, status) => {
    const existing = db.attendance.find((a) => a.employeeId === empId && a.date === attDate);
    if (existing) {
      editItem(STORAGE_KEYS.ATTENDANCE, existing.id, { status });
    } else {
      createItem(STORAGE_KEYS.ATTENDANCE, {
        id: generateSequentialCode('ATT', db.attendance),
        employeeId: empId,
        date: attDate,
        status,
      });
    }
    toast.success(`Marked ${status} for ${attDate}.`);
  };

  const selectedSalEmp = db.employees.find((e) => e.id === salForm.employeeId);
  const calcSalAmount = () => {
    if (!selectedSalEmp) return 0;
    if (selectedSalEmp.salaryType === 'Daily') return Number(selectedSalEmp.rate) * Number(salForm.daysPresent || 0);
    return Number(selectedSalEmp.rate);
  };

  const handlePaySalary = (e) => {
    e.preventDefault();
    if (!salForm.approved) {
      toast.error('Owner approval is required before paying salary (F27 Decision 4).');
      return;
    }
    const amt = calcSalAmount();
    const id = generateSequentialCode('SAL', db.salaryPayments);
    createItem(STORAGE_KEYS.SALARY_PAYMENTS, {
      id,
      employeeId: salForm.employeeId,
      period: salForm.period,
      daysPresent: Number(salForm.daysPresent || 0),
      calculatedAmount: amt,
      paidAmount: amt,
      approved: true,
      status: 'Paid',
      date: todayDate(),
      mode: salForm.mode,
    });
    toast.success(`Salary ${id} (${formatCurrency(amt)}) paid & recorded.`);
    setSalModal(false);
  };

  const handleSaveExpense = (e) => {
    e.preventDefault();
    const payload = { ...expForm, amount: Number(expForm.amount || 0) };
    if (editingExp) {
      editItem(STORAGE_KEYS.EXPENSES, editingExp.id, payload);
      toast.success(`Expense ${editingExp.id} updated.`);
    } else {
      const id = generateSequentialCode('EXP', db.expenses);
      createItem(STORAGE_KEYS.EXPENSES, { ...payload, id });
      toast.success(`Expense ${id} recorded.`);
    }
    setExpModal(false);
    setEditingExp(null);
  };

  const getEmpName = (id) => db.employees.find((e) => e.id === id)?.name || id;

  const empColumns = [
    { key: 'id', label: 'Emp ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
    { key: 'name', label: 'Name', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-[#64748B]">{r.mobile}</p></div> },
    { key: 'designation', label: 'Designation' },
    { key: 'salaryType', label: 'Salary Type' },
    { key: 'rate', label: 'Rate', align: 'right', render: (r) => formatCurrency(r.rate) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => { setEditingEmp(r); setEmpForm(r); setEmpModal(true); }} className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => setConfirmDelEmp(r)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="HR, Attendance, Salary & Business Expenses (F27)"
        description="Manage staff records, daily attendance, owner-approved payroll, and operating expenses."
        breadcrumbs={[{ label: 'HR & Expenses' }, { label: 'Management' }]}
      />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'employees', label: `Employees (${db.employees.length})` },
          { id: 'attendance', label: 'Daily Attendance' },
          { id: 'salary', label: `Salary Payments (${db.salaryPayments.length})` },
          { id: 'expenses', label: `Business Expenses (${db.expenses.length})` },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === t.id ? 'bg-[#176B45] text-white' : 'bg-white text-[#64748B]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'employees' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { setEditingEmp(null); setEmpForm({ name: '', mobile: '', designation: 'Field Supervisor', joiningDate: todayDate(), salaryType: 'Daily', rate: 800, status: 'Active' }); setEmpModal(true); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" /> Add Employee
            </button>
          </div>
          <DataTable columns={empColumns} data={db.employees} searchPlaceholder="Search employee..." searchKeys={['id', 'name', 'designation']} />
        </div>
      )}

      {tab === 'attendance' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Attendance Sheet</h3>
            <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm" />
          </div>
          <div className="divide-y divide-slate-100">
            {db.employees.map((emp) => {
              const rec = db.attendance.find((a) => a.employeeId === emp.id && a.date === attDate);
              return (
                <div key={emp.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#1E293B]">{emp.name} ({emp.id})</p>
                    <p className="text-[#64748B]">{emp.designation} • {emp.salaryType}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {['Present', 'Half Day', 'Absent', 'Leave'].map((st) => (
                      <button
                        key={st}
                        onClick={() => markAttendance(emp.id, st)}
                        className={`rounded-md px-2.5 py-1 font-medium border ${
                          rec?.status === st ? 'bg-[#176B45] text-white border-[#176B45]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'salary' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setSalModal(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" /> Calculate & Pay Salary
            </button>
          </div>
          <DataTable
            columns={[
              { key: 'id', label: 'Salary ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
              { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
              { key: 'employeeId', label: 'Employee', render: (r) => getEmpName(r.employeeId) },
              { key: 'period', label: 'Period' },
              { key: 'daysPresent', label: 'Days', align: 'right' },
              { key: 'paidAmount', label: 'Paid', align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.paidAmount)}</span> },
              { key: 'mode', label: 'Mode' },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ]}
            data={db.salaryPayments}
            searchPlaceholder="Search salary ID, period..."
          />
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { setEditingExp(null); setExpForm({ date: todayDate(), category: 'Fuel', description: '', amount: '', paidMode: 'Cash', reference: '' }); setExpModal(true); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" /> Record Expense
            </button>
          </div>
          <DataTable
            columns={[
              { key: 'id', label: 'Expense ID', render: (r) => <span className="font-semibold text-[#176B45]">{r.id}</span> },
              { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
              { key: 'category', label: 'Category' },
              { key: 'description', label: 'Description' },
              { key: 'paidMode', label: 'Mode' },
              { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.amount)}</span> },
              {
                key: 'actions',
                label: 'Actions',
                sortable: false,
                align: 'right',
                render: (r) => (
                  <div className="flex justify-end gap-1">
                    <button onClick={() => { setEditingExp(r); setExpForm(r); setExpModal(true); }} className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setConfirmDelExp(r)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ),
              },
            ]}
            data={db.expenses}
            searchPlaceholder="Search category, description..."
            filters={[{ key: 'category', label: 'Category', options: ['Transport', 'Fuel', 'Labour', 'Salary', 'Rent', 'Electricity', 'Maintenance', 'Promotion', 'Other Expenses'] }]}
          />
        </div>
      )}

      {/* Employee Modal */}
      <Modal open={empModal} onClose={() => setEmpModal(false)} title={editingEmp ? 'Edit Employee' : 'Add Employee'} size="md">
        <form onSubmit={handleSaveEmp} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><label className="mb-1 block text-xs text-[#64748B]">Name *</label><input required value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block text-xs text-[#64748B]">Mobile *</label><input required value={empForm.mobile} onChange={(e) => setEmpForm({ ...empForm, mobile: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block text-xs text-[#64748B]">Designation</label><input value={empForm.designation} onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <div>
            <label className="mb-1 block text-xs text-[#64748B]">Salary Type</label>
            <select value={empForm.salaryType} onChange={(e) => setEmpForm({ ...empForm, salaryType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option>Daily</option><option>Weekly</option><option>Monthly</option>
            </select>
          </div>
          <div><label className="mb-1 block text-xs text-[#64748B]">Rate (₹)</label><input type="number" required value={empForm.rate} onChange={(e) => setEmpForm({ ...empForm, rate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block text-xs text-[#64748B]">Joining Date</label><input type="date" value={empForm.joiningDate} onChange={(e) => setEmpForm({ ...empForm, joiningDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEmpModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Save</button>
          </div>
        </form>
      </Modal>

      {/* Salary Modal */}
      <Modal open={salModal} onClose={() => setSalModal(false)} title="Calculate & Pay Salary (F27)" size="sm">
        <form onSubmit={handlePaySalary} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-[#64748B]">Employee</label>
            <select value={salForm.employeeId} onChange={(e) => setSalForm({ ...salForm, employeeId: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              {db.employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.salaryType} ₹{e.rate})</option>)}
            </select>
          </div>
          <div><label className="mb-1 block text-xs text-[#64748B]">Period</label><input value={salForm.period} onChange={(e) => setSalForm({ ...salForm, period: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block text-xs text-[#64748B]">Days Present</label><input type="number" value={salForm.daysPresent} onChange={(e) => setSalForm({ ...salForm, daysPresent: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <div className="rounded-lg bg-[#EAF5ED] p-3 text-xs font-bold text-[#176B45]">Calculated Salary: {formatCurrency(calcSalAmount())}</div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={salForm.approved} onChange={(e) => setSalForm({ ...salForm, approved: e.target.checked })} />
            Owner Approved for Payout
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSalModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Pay Salary</button>
          </div>
        </form>
      </Modal>

      {/* Expense Modal */}
      <Modal open={expModal} onClose={() => setExpModal(false)} title="Record Business Expense (F27)" size="sm">
        <form onSubmit={handleSaveExpense} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-[#64748B]">Category</label>
            <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              {['Transport', 'Fuel', 'Labour', 'Salary', 'Rent', 'Electricity', 'Maintenance', 'Promotion', 'Other Expenses'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div><label className="mb-1 block text-xs text-[#64748B]">Description *</label><input required value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block text-xs text-[#64748B]">Amount (₹) *</label><input type="number" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
            <div><label className="mb-1 block text-xs text-[#64748B]">Date</label><input type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white">Save Expense</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelEmp}
        onClose={() => setConfirmDelEmp(null)}
        title="Delete Employee"
        message={`Delete ${confirmDelEmp?.name}?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.EMPLOYEES, confirmDelEmp.id);
          toast.success('Employee deleted.');
        }}
      />
      <ConfirmDialog
        open={!!confirmDelExp}
        onClose={() => setConfirmDelExp(null)}
        title="Delete Expense"
        message={`Delete expense ${confirmDelExp?.id}?`}
        onConfirm={() => {
          removeItem(STORAGE_KEYS.EXPENSES, confirmDelExp.id);
          toast.success('Expense deleted.');
        }}
      />
    </div>
  );
}
