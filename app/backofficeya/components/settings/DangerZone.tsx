"use client";

import React, { useState } from "react";
import { Database, RotateCcw } from "lucide-react";

interface Props {
  outlets: { id: string; name: string }[];
  selectedOutletFilter: string;
  onResetPos: (outletId: string) => void;
  onResetDb: () => void;
}

function DangerZone({ outlets, selectedOutletFilter, onResetPos, onResetDb }: Props) {
  const [outletId, setOutletId] = useState(selectedOutletFilter);
  return (
    <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 space-y-3">
      <h3 className="font-extrabold text-sm text-rose-700">Zona bahaya</h3>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl p-3 border border-rose-200">
        <div className="text-xs">
          <p className="font-bold text-slate-800">Reset POS</p>
          <p className="text-slate-500">Hapus transaksi, pengeluaran kasir &amp; shift closing kedai terpilih.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={outletId}
            onChange={(e) => setOutletId(e.target.value)}
            className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-800"
          >
            <option value="all">Semua kedai</option>
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
          <button
            onClick={() => onResetPos(outletId)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-600 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset POS
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl p-3 border border-rose-200">
        <div className="text-xs">
          <p className="font-bold text-slate-800">Reset database</p>
          <p className="text-slate-500">Hapus seluruh database &amp; isi ulang data awal (khusus testing).</p>
        </div>
        <button
          onClick={onResetDb}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition"
        >
          <Database className="w-3.5 h-3.5" /> Reset database
        </button>
      </div>
    </div>
  );
}

export default React.memo(DangerZone);
