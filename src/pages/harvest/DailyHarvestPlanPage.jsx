import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Copy, MessageSquare, MapPin, Phone } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STORAGE_KEYS } from '../../services/storageService';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatDate, formatNumber, generateSequentialCode } from '../../utils/generators';

export default function DailyHarvestPlanPage() {
  const { db, createItem } = useApp();
  const [selectedDate, setSelectedDate] = useState('');

  const planned = useMemo(() => {
    return db.harvestRequests.filter((r) => {
      const hasPlan = ['Planned', 'Harvest Confirmed', 'Plucked'].includes(r.status) && r.assignedPluckerId;
      if (!hasPlan) return false;
      if (selectedDate && r.plannedDate !== selectedDate) return false;
      return true;
    });
  }, [db.harvestRequests, selectedDate]);

  // Group by plucker
  const byPlucker = useMemo(() => {
    const map = {};
    planned.forEach((r) => {
      if (!map[r.assignedPluckerId]) map[r.assignedPluckerId] = [];
      map[r.assignedPluckerId].push(r);
    });
    return Object.entries(map).map(([pluckerId, items]) => ({
      plucker: db.workers.find((w) => w.id === pluckerId),
      items,
    }));
  }, [planned, db.workers]);

  const buildMessage = (plucker, items) => {
    const lines = items.map((r, i) => {
      const farmer = db.farmOwners.find((f) => f.id === r.farmerId);
      const farm = db.farms.find((fm) => fm.id === r.farmId);
      return `${i + 1}. ${farm?.farmName} (${farmer?.name}, ${farmer?.mobile}) | DigiPin: ${farm?.digiPin} | Landmark: ${farmer?.landmark || '-'} | Date: ${formatDate(r.plannedDate)} | Est: ${r.expectedQty} nuts`;
    });
    return `Hello ${plucker?.name},\nToday's Harvest Day Plan:\n${lines.join('\n')}\n- ${db.traderProfile?.businessName}`;
  };

  const handleCopyAndLog = (plucker, items) => {
    const msg = buildMessage(plucker, items);
    navigator.clipboard?.writeText(msg);
    createItem(STORAGE_KEYS.MESSAGE_HISTORY, {
      id: generateSequentialCode('MSG', db.messageHistory),
      date: new Date().toISOString(),
      channel: 'WhatsApp',
      recipientType: 'Plucker',
      recipientId: plucker?.id,
      recipientName: plucker?.name,
      content: msg,
      status: 'Copied & Logged (No External API)',
    });
    toast.success(`Day plan copied & logged to Message History for ${plucker?.name}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Harvest Plan (F08)"
        description="Plucker-wise daily harvest schedule with farm DigiPin, landmark, contacts, and WhatsApp message preview."
        breadcrumbs={[{ label: 'Harvest Management' }, { label: 'Daily Harvest Plan' }]}
        actions={
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
            />
            {selectedDate && (
              <button onClick={() => setSelectedDate('')} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium">
                Show All
              </button>
            )}
          </div>
        }
      />

      {byPlucker.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-[#64748B]">
          No planned harvests match the selected date.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {byPlucker.map(({ plucker, items }) => {
            const previewMsg = buildMessage(plucker, items);
            return (
              <div key={plucker?.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-[#1E293B]">{plucker?.name}</h3>
                    <p className="text-xs text-[#64748B] flex items-center gap-2">
                      <Phone className="h-3 w-3" /> {plucker?.mobile} • {plucker?.area}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopyAndLog(plucker, items)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#125537]"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy & Log Plan
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((r) => {
                    const farmer = db.farmOwners.find((f) => f.id === r.farmerId);
                    const farm = db.farms.find((fm) => fm.id === r.farmId);
                    return (
                      <div key={r.id} className="flex items-start justify-between rounded-lg bg-[#F5F8F5] p-3 text-xs">
                        <div>
                          <p className="font-semibold text-[#1E293B]">{r.id} • {farm?.farmName}</p>
                          <p className="text-[#64748B]">{farmer?.name} ({farmer?.mobile})</p>
                          <p className="mt-0.5 flex items-center gap-1 text-[#176B45]">
                            <MapPin className="h-3 w-3" /> {farm?.location} • DigiPin: {farm?.digiPin}
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <StatusBadge status={r.status} />
                          <p className="text-[#64748B]">{formatDate(r.plannedDate)} • {formatNumber(r.expectedQty)} nuts</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-lg border border-emerald-200 bg-[#EAF5ED]/60 p-3">
                  <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#176B45]">
                    <MessageSquare className="h-3.5 w-3.5" /> WhatsApp Message Preview (Local Demo)
                  </p>
                  <pre className="whitespace-pre-wrap font-sans text-xs text-[#1E293B]">{previewMsg}</pre>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
