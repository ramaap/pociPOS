"use client";

import React from "react";
import { KeyRound } from "lucide-react";
import DangerZone from "./DangerZone";

interface Props {
  isAutoSync: boolean;
  setIsAutoSync: (v: boolean) => void;
  syncIntervalSeconds: number;
  onOpenChangePin: () => void;
  outlets: { id: string; name: string }[];
  selectedOutletFilter: string;
  onResetPos: (outletId: string) => void;
  onResetDb: () => void;
}

function SettingsPanel({
  isAutoSync, setIsAutoSync, syncIntervalSeconds, onOpenChangePin,
  outlets, selectedOutletFilter, onResetPos, onResetDb,
}: Props) {
  return (
    <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
      <h2 className="font-extrabold text-base text-slate-900">Pengaturan</h2>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
        <div className="text-xs">
          <p className="font-bold text-slate-800">Live sync</p>
          <p className="text-slate-500">Data diperbarui otomatis setiap {syncIntervalSeconds} detik.</p>
        </div>
        <button
          onClick={() => setIsAutoSync(!isAutoSync)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${isAutoSync ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"}`}
        >
          {isAutoSync ? "Aktif (klik untuk jeda)" : "Dijeda (klik untuk aktifkan)"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
        <div className="text-xs">
          <p className="font-bold text-slate-800">PIN admin</p>
          <p className="text-slate-500">Ganti PIN keamanan owner portal.</p>
        </div>
        <button
          onClick={onOpenChangePin}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-700 transition"
        >
          <KeyRound className="w-3.5 h-3.5" /> Ganti PIN
        </button>
      </div>

      <DangerZone
        outlets={outlets}
        selectedOutletFilter={selectedOutletFilter}
        onResetPos={onResetPos}
        onResetDb={onResetDb}
      />
    </section>
  );
}

export default React.memo(SettingsPanel);
