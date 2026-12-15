"use client";

import React from "react";
import type { AdminView } from "./nav-config";

interface Props { views: AdminView[]; activeKey: string; onSelect: (view: AdminView) => void; }

function AdminSubNav({ views, activeKey, onSelect }: Props) {
  return (
    <nav className="w-full xl:w-56 shrink-0 flex xl:flex-col gap-1 overflow-x-auto xl:overflow-visible text-xs bg-white rounded-2xl p-2 shadow-sm border border-slate-200 xl:self-start">
      {views.filter((v) => v.enabled).map((v) => (
        <button
          key={v.key}
          onClick={() => onSelect(v)}
          className={`text-left whitespace-nowrap px-3 py-2 rounded-xl font-bold transition ${activeKey === v.key ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
        >
          {v.label}
        </button>
      ))}
    </nav>
  );
}

export default React.memo(AdminSubNav);
