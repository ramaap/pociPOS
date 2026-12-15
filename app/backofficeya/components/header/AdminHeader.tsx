"use client";

import React from "react";
import { PlusCircle } from "lucide-react";
import SyncStatusDot, { SyncState } from "./SyncStatusDot";
import AdminOverflowMenu from "./AdminOverflowMenu";

interface Props {
  onRestock: () => void;
  syncState: SyncState;
  onRefresh: () => void;
  onOpenBackup: () => void;
  onOpenChangePin: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

function AdminHeader({ onRestock, syncState, onRefresh, onOpenBackup, onOpenChangePin, onOpenSettings, onLogout }: Props) {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-white p-1 flex items-center justify-center shadow-md shrink-0 border border-amber-400 overflow-hidden">
            <img src="/logo.jpg" alt="Logo Teh Cap Poci" className="w-full h-full object-contain" />
          </div>
          <h1 className="font-extrabold text-base sm:text-lg tracking-tight">YA! Dashboard</h1>
        </div>

        <div className="flex items-center space-x-2">
          <SyncStatusDot syncState={syncState} onRefresh={onRefresh} />
          <button
            onClick={onRestock}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Restock</span>
          </button>
          <AdminOverflowMenu
            onOpenBackup={onOpenBackup}
            onOpenChangePin={onOpenChangePin}
            onOpenSettings={onOpenSettings}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  );
}

export default React.memo(AdminHeader);
