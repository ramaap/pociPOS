"use client";

import React, { useEffect, useState } from "react";

interface Row { code: string; name: string; system: number }

// Hitungan order per platform vs POS. value/onChange: kode -> teks angka.
export default function OnlineCountsSection({ outletId, value, onChange }: { outletId: string; value: Record<string, string>; onChange: (code: string, v: string) => void }) {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    if (!outletId) return;
    fetch(`/api/closing?online=1&outletId=${encodeURIComponent(outletId)}`)
      .then((r) => r.json())
      .then((d) => setRows(d.onlineCounts ?? []))
      .catch(() => setRows([]));
  }, [outletId]);

  if (rows.length === 0) return null;
  return (
    <div>
      <p className="block text-sm font-semibold text-slate-800 mb-1">9. Jumlah Order Online per Platform</p>
      <p className="text-xs text-slate-500 mb-2">Hitung order selesai di aplikasi merchant tiap platform selama shift ini.</p>
      <div className="space-y-2">
        {rows.map((r) => {
          const raw = value[r.code] ?? "";
          const diff = raw === "" ? null : parseInt(raw, 10) - r.system;
          return (
            <div key={r.code} className="flex items-center gap-3">
              <label htmlFor={`online-${r.code}`} className="w-28 text-sm font-semibold text-slate-700">{r.name}</label>
              <input
                id={`online-${r.code}`}
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                required
                value={raw}
                onChange={(e) => onChange(r.code, e.target.value)}
                className="w-24 px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold text-slate-900"
              />
              <span className="text-xs text-slate-500">POS: {r.system}</span>
              {diff !== null && !isNaN(diff) && (
                <span className={`text-xs font-bold ${diff === 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {diff === 0 ? "Selisih 0 (OK)" : `Selisih ${diff > 0 ? "+" : ""}${diff}`}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
