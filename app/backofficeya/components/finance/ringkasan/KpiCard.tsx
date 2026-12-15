"use client";

import React from "react";

interface Props { label: string; value: string; valueClass?: string; sub: string; children?: React.ReactNode; }

function KpiCard({ label, value, valueClass = "text-slate-900", sub, children }: Props) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex flex-col gap-2">
      <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">{label}</span>
      <h3 className={`text-2xl font-black font-mono tracking-tight ${valueClass}`}>{value}</h3>
      {children}
      <p className="text-[11px] text-slate-500 font-mono">{sub}</p>
    </div>
  );
}

export default React.memo(KpiCard);
