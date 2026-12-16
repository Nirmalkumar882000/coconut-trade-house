import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { toast } from 'sonner';
import { Save, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import { generateSequentialCode } from '../../utils/generators';
import { isValidMobile } from '../../utils/validators';

export default function BuyerProfilePage() {
  const { db, createItem, editItem } = useApp();
  const { activeBuyer, setActiveBuyerId } = useOutletContext();
  const [isNewMode, setIsNewMode] = useState(!activeBuyer);

  const empty = {
    name: '',
    businessName: '',
    buyerType: 'Wholesale',
    mobile: '',
    email: '',
    address: '',
    digiPin: '',
    gstNumber: '',
    distanceKm: 25,
  };

  const [form, setForm] = useState(activeBuyer || empty);

  useEffect(() => {
    if (!isNewMode && activeBuyer) {
      setForm(activeBuyer);
    }
  }, [activeBuyer, isNewMode]);

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.businessName.trim() || !form.name.trim()) return toast.error('Business and contact name are required.');
    if (!isValidMobile(form.mobile)) return toast.error('Valid 10-digit mobile number is required.');

    if (isNewMode || !activeBuyer) {
      const id = generateSequentialCode('BYR', db.buyers);
      createItem(STORAGE_KEYS.BUYERS, {
        ...form,
        id,
        creditLimit: 0,
        creditDays: 0,
        openingBalance: 0,
        paymentTerms: 'Advance / COD',
        status: 'Active',
        distanceKm: Number(form.distanceKm || 25),
      });
      setActiveBuyerId(id);
      setIsNewMode(false);
      toast.success(`Buyer account ${id} registered and synced with Trader Portal!`);
    } else {
      editItem(STORAGE_KEYS.BUYERS, activeBuyer.id, {
        ...form,
        distanceKm: Number(form.distanceKm || 25),
      });
      toast.success('Buyer profile updated.');
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B]">{isNewMode ? 'Register New Buyer' : 'My Buyer Profile'}</h1>
          <p className="text-xs text-[#64748B]">Synced directly with the Trader Agent Portal master records.</p>
        </div>
        {activeBuyer && (
          <button
            type="button"
            onClick={() => {
              setIsNewMode((v) => !v);
              setForm(!isNewMode ? empty : activeBuyer);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#1E293B]"
          >
            <UserPlus className="h-3.5 w-3.5" /> {isNewMode ? 'Back to My Profile' : 'Register Another Buyer'}
          </button>
        )}
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2">
        <div><label className="mb-1 block text-xs text-[#64748B]">Business Name *</label><input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
        <div><label className="mb-1 block text-xs text-[#64748B]">Contact Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
        <div>
          <label className="mb-1 block text-xs text-[#64748B]">Buyer Type</label>
          <select value={form.buyerType} onChange={(e) => setForm({ ...form, buyerType: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option>Wholesale</option><option>Market</option><option>Factory</option>
          </select>
        </div>
        <div><label className="mb-1 block text-xs text-[#64748B]">Mobile *</label><input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
        <div><label className="mb-1 block text-xs text-[#64748B]">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
        <div><label className="mb-1 block text-xs text-[#64748B]">DigiPin</label><input value={form.digiPin} onChange={(e) => setForm({ ...form, digiPin: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
        <div className="sm:col-span-2"><label className="mb-1 block text-xs text-[#64748B]">Delivery Address</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
        <div className="sm:col-span-2 flex justify-end pt-2">
          <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#176B45] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#125537]">
            <Save className="h-4 w-4" /> {isNewMode ? 'Register Buyer' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
