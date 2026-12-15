"use client";

import React from "react";

export interface SyncState {
  isAutoSync: boolean;
  loading: boolean;
  lastSyncedTime: Date;
}

interface Props {
  syncState: SyncState;
  onRefresh: () => void;
}

// Static dot (no animate-ping). Click = manual refresh.
function SyncStatusDot({ syncState, onRefresh }: Props) {
  const { isAutoSync, loading, lastSyncedTime } = syncState;
  const label = loading ? "Menyinkron…" : isAutoSync ? "Tersinkron" : "Sync dijeda";
  const dot = loading ? "bg-amber-400" : isAutoSync ? "bg-emerald-500" : "bg-slate-500";
  return (
    <button
      onClick={onRefresh}
      disabled={loading}
      title={`Terakhir sinkron ${lastSyncedTime.toLocaleTimeString("id-ID")}. Klik untuk refresh.`}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700/80 text-[11px] font-bold text-slate-300 hover:text-white transition"
    >
      <span className={`inline-flex rounded-full h-2 w-2 ${dot}`} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

export default React.memo(SyncStatusDot);
