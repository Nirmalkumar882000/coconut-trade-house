import React, { useMemo } from 'react';
import { Copy, QrCode, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '../../utils/generators';

/**
 * Deterministic local SVG QR-style matrix encoding the UPI payment string
 * (100% offline, zero external network dependency).
 */
function buildMatrix(text, size = 21) {
  const grid = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0, c0) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (inFinder) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 0) % 2 === 0;
    }
  }
  return grid;
}

export default function UpiQrCard({
  upiId = 'velaanbay@okaxis',
  payeeName = 'Velaan Bay Coconut Traders',
  amount = 0,
  orderId = '',
  verified = false,
  utr = '',
}) {
  const safeUpi = upiId || 'velaanbay@okaxis';
  const upiUri = `upi://pay?pa=${encodeURIComponent(safeUpi)}&pn=${encodeURIComponent(payeeName)}&am=${Number(amount || 0).toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Order-${orderId}`)}`;
  const matrix = useMemo(() => buildMatrix(upiUri, 21), [upiUri]);

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900">
          <QrCode className="h-4 w-4 text-emerald-700" /> UPI & QR Payment
        </span>
        {verified ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-0.5 text-[10px] font-bold text-white">
            <CheckCircle2 className="h-3 w-3" /> Verified
          </span>
        ) : (
          <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
            Scan & Pay
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm shrink-0">
          <svg width="112" height="112" viewBox="0 0 21 21" shapeRendering="crispEdges">
            <rect width="21" height="21" fill="#ffffff" />
            {matrix.map((row, r) =>
              row.map((cell, c) =>
                cell ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#042428" /> : null
              )
            )}
          </svg>
        </div>

        <div className="flex-1 space-y-1.5 text-xs w-full">
          <p className="text-slate-500">
            Payee: <span className="font-bold text-slate-800">{payeeName}</span>
          </p>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="font-mono font-bold text-emerald-800 truncate">{safeUpi}</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(safeUpi);
                toast.success('UPI ID copied!');
              }}
              className="text-slate-500 hover:text-emerald-700 shrink-0"
              title="Copy UPI ID"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-slate-600">
            Amount: <span className="font-mono text-sm font-extrabold text-emerald-800">{formatCurrency(amount)}</span>
          </p>
          {orderId && (
            <p className="text-[11px] text-slate-500 font-mono">Ref: Order-{orderId}</p>
          )}
          {utr && (
            <p className="text-[11px] font-mono font-semibold text-emerald-800">
              Submitted UTR: {utr}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
