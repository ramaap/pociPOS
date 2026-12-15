"use client";

import React from "react";
import { formatRp } from "@/lib/finance/ringkasan";
import type { PlatformRow } from "@/lib/online/report";

function PlatformTable({ platforms }: { platforms: PlatformRow[] }) {
  if (platforms.length === 0) return <p className="text-sm text-slate-500">Belum ada order online di periode ini.</p>;
  const maxNet = Math.max(1, ...platforms.map((p) => p.net));
  return (
    <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200">
      <table className="w-full text-xs">
        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider">
          <tr>
            <th className="text-left p-3">Platform</th>
            <th className="text-right p-3">Order</th>
            <th className="text-right p-3">Cup</th>
            <th className="text-right p-3">Omzet kotor</th>
            <th className="text-right p-3">Potongan platform</th>
            <th className="text-right p-3">Net diterima</th>
            <th className="text-right p-3">Rata-rata order</th>
            <th className="text-right p-3">HPP + kemasan</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {platforms.map((p) => (
            <tr key={p.code} className="border-t border-slate-100">
              <td className="p-3 font-sans font-bold text-slate-800">
                {p.name}
                <div className="h-1.5 mt-1 rounded-full bg-slate-100 overflow-hidden" aria-hidden>
                  <div className="h-full bg-emerald-500" style={{ width: `${(Math.max(0, p.net) / maxNet) * 100}%` }} />
                </div>
              </td>
              <td className="p-3 text-right">{p.orders}</td>
              <td className="p-3 text-right">{p.cups}</td>
              <td className="p-3 text-right">{formatRp(p.revenue)}</td>
              <td className="p-3 text-right text-rose-600">-{formatRp(p.cut)}</td>
              <td className="p-3 text-right font-bold text-emerald-700">{formatRp(p.net)}</td>
              <td className="p-3 text-right">{formatRp(p.avgOrder)}</td>
              <td className="p-3 text-right">{formatRp(p.hpp + p.packagingCost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default React.memo(PlatformTable);
