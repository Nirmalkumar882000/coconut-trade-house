import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Building2, Save, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import { isValidGST, isValidPAN, isValidDigiPin, isValidMobile } from '../../utils/validators';

export default function TraderProfilePage() {
  const { db, updateTraderProfile } = useApp();
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: db.traderProfile });

  useEffect(() => {
    reset(db.traderProfile);
  }, [db.traderProfile, reset]);

  const gstRegistered = watch('gstRegistered');

  const onSubmit = (data) => {
    if (!isValidMobile(data.mobile)) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!isValidDigiPin(data.digiPin)) {
      toast.error('Please enter a valid DigiPin.');
      return;
    }
    if (data.gstRegistered && !isValidGST(data.gstNumber)) {
      toast.error('Invalid GSTIN format (e.g. 33AABFK4521M1Z5).');
      return;
    }
    if (data.panNumber && !isValidPAN(data.panNumber)) {
      toast.error('Invalid PAN format (e.g. AABFK4521M).');
      return;
    }
    updateTraderProfile({
      ...data,
      gstNumber: data.gstRegistered ? String(data.gstNumber || '').toUpperCase() : '',
      panNumber: String(data.panNumber || '').toUpperCase(),
    });
    toast.success('Trader profile saved to LocalStorage.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trader Profile (F01)"
        description="Manage your coconut trading business identity, GST/PAN compliance, DigiPin, and Buyer Portal storefront."
        breadcrumbs={[{ label: 'Master Management' }, { label: 'Trader Profile' }]}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#176B45] text-lg font-bold text-white">
              {watch('logoText') || 'VB'}
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#1E293B]">{watch('businessName') || 'Trader Business'}</h2>
              <p className="text-xs text-[#64748B]">
                Buyer Portal Storefront:{' '}
                <span className="font-semibold text-[#176B45]">
                  {watch('storefrontActive') ? 'Active' : 'Inactive'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125537]"
          >
            <Save className="h-4 w-4" /> Save Profile
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Business Name *</label>
            <input
              {...register('businessName', { required: 'Business name is required' })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#176B45] focus:outline-none"
            />
            {errors.businessName && <p className="mt-1 text-xs text-red-600">{errors.businessName.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Contact Person *</label>
            <input
              {...register('contactPerson', { required: 'Required' })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Proprietor / Partners</label>
            <input
              {...register('proprietorPartners')}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Mobile Number *</label>
            <input
              {...register('mobile', { required: 'Required' })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Email Address</label>
            <input
              type="email"
              {...register('email')}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Business UPI ID (for Buyer QR)</label>
            <input
              {...register('upiId')}
              placeholder="business@okaxis"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">DigiPin *</label>
            <input
              {...register('digiPin', { required: 'DigiPin is required' })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Business Address *</label>
            <input
              {...register('address', { required: 'Required' })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">Logo Initials (2-3 chars)</label>
            <input
              maxLength={3}
              {...register('logoText')}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">PAN Number</label>
            <input
              {...register('panNumber')}
              placeholder="AABFK4521M"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase focus:border-[#176B45] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3 pt-5">
            <input
              id="gstRegistered"
              type="checkbox"
              {...register('gstRegistered')}
              className="h-4 w-4 rounded border-slate-300 text-[#176B45] focus:ring-[#176B45]"
            />
            <label htmlFor="gstRegistered" className="text-sm font-medium text-[#1E293B]">
              GST Registered (Decision F01-3)
            </label>
          </div>

          {gstRegistered && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">GSTIN *</label>
              <input
                {...register('gstNumber')}
                placeholder="33AABFK4521M1Z5"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase focus:border-[#176B45] focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center gap-3 pt-5">
            <input
              id="storefrontActive"
              type="checkbox"
              {...register('storefrontActive')}
              className="h-4 w-4 rounded border-slate-300 text-[#176B45] focus:ring-[#176B45]"
            />
            <label htmlFor="storefrontActive" className="text-sm font-medium text-[#1E293B]">
              Activate Buyer Portal Storefront
            </label>
          </div>
        </div>

        <div className="mt-6 rounded-lg bg-[#EAF5ED] p-3 text-xs text-[#176B45] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            {gstRegistered
              ? 'GSTIN will be printed on sales invoices and item GST % from the Product Catalogue will apply.'
              : 'Trader is not GST registered: GSTIN will be omitted and sales invoices will print without GST.'}
          </span>
        </div>
      </form>
    </div>
  );
}
