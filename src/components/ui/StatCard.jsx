import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'green', onClick }) {
  const tones = {
    green: 'bg-[#EAF5ED] text-[#176B45]',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    blue: 'bg-sky-50 text-sky-700',
    slate: 'bg-slate-100 text-slate-700',
  };

  return (
    <div
      onClick={onClick}
      className={`rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all ${
        onClick ? 'cursor-pointer hover:border-[#2FA66A]/60 hover:shadow' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-[#64748B]">{title}</p>
          <p className="mt-1.5 truncate text-xl font-bold text-[#1E293B]">{value}</p>
          {subtitle && <p className="mt-1 truncate text-xs text-[#64748B]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tones[tone] || tones.green}`}>
            <Icon className="h-4.5 w-4.5" />
          </div>
        )}
      </div>
    </div>
  );
}
