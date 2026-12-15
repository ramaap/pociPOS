"use client";

import React, { useState } from "react";
import { DEFAULT_DAILY_REVENUE_TARGET } from "@/lib/finance/targets";

interface Props { outlets: { id: string; name: string; target_revenue_daily?: number }[]; onSaved: () => void; }

// Target omzet harian per kedai -> POST /api/admin/outlets {action:"update"}.
export default function OutletRevenueTarget({ outlets, onSaved }: Props) {
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");

  const save = async (id: string) => {
    const v = Number(edits[id]);
    if (!(v > 0)) return setErr("Target harus > 0");
    setErr("");
    const res = await fetch("/api/admin/outlets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update", id, target_revenue_daily: v }) });
    if (!res.ok) return setErr("Gagal menyimpan target");
    setEdits(({ [id]: _, ...rest }) => rest);
    onSaved();
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-3">
      <div>
        <h3 className="text-base font-extrabold text-slate-900">Target omzet harian</h3>
        <p className="text-xs text-slate-500">Dipakai di Keuangan &gt; Ringkasan (per hari buka).</p>
      </div>
      {err && <p className="text-xs font-semibold text-rose-600">{err}</p>}
      {outlets.map((o) => (
        <div key={o.id} className="flex items-center gap-3 text-sm">
          <span className="w-40 font-bold truncate">{o.name}</span>
          <input
            className="w-36 border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm"
            inputMode="numeric"
            value={edits[o.id] ?? String(o.target_revenue_daily ?? DEFAULT_DAILY_REVENUE_TARGET)}
            onChange={(e) => setEdits((s) => ({ ...s, [o.id]: e.target.value }))}
          />
          <button className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 text-white disabled:opacity-40" disabled={edits[o.id] === undefined} onClick={() => save(o.id)}>Simpan</button>
        </div>
      ))}
    </div>
  );
}
