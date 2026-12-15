"use client";

import React from "react";
import { ADMIN_NAV, type AdminTabKey } from "./nav-config";

interface Props { activeTab: AdminTabKey; onSelectTab: (tab: AdminTabKey) => void; }

function AdminTabNav({ activeTab, onSelectTab }: Props) {
  return (
    <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-200 flex flex-wrap gap-1.5">
      {ADMIN_NAV.map((t) => {
        const Icon = t.icon;
        return (
          <button
            key={t.key}
            onClick={() => onSelectTab(t.key)}
            className={`flex-1 min-w-[110px] py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition ${activeTab === t.key ? "bg-emerald-600 text-white shadow-md" : "text-slate-600 hover:bg-slate-100"}`}
          >
            <Icon className="w-4 h-4" />
            <span>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default React.memo(AdminTabNav);
