"use client";

import React from "react";
import { formatRp } from "@/lib/finance/ringkasan";
import type { ChannelsDTO } from "@/lib/online/report";

function ChannelCompare({ channels }: { channels: ChannelsDTO }) {
  const { offline, online, wasteOnline } = channels;
  const total = offline.revenue + online.revenue;
  const onlinePct = total > 0 ? Math.round((online.revenue / total) * 100) : 0;
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
      <h3 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Offline vs online</h3>
      <div className="h-2 rounded-full bg-sky-200 overflow-hidden" role="img" aria-label={`Online ${onlinePct}% dari omzet`}>
        <div className="h-full bg-emerald-500" style={{ width: `${onlinePct}%` }} />
      </div>
      <table className="w-full">
        <thead className="text-slate-500 text-[10px] uppercase">
          <tr><th className="text-left py-1">Channel</th><th className="text-right">Order</th><th className="text-right">Cup</th><th className="text-right">Omzet kotor</th></tr>
        </thead>
        <tbody className="font-mono">
          <tr className="border-t border-slate-100"><td className="py-1.5 font-sans">Offline (kedai)</td><td className="text-right">{offline.orders}</td><td className="text-right">{offline.cups}</td><td className="text-right">{formatRp(offline.revenue)}</td></tr>
          <tr className="border-t border-slate-100"><td className="py-1.5 font-sans">Online ({onlinePct}%)</td><td className="text-right">{online.orders}</td><td className="text-right">{online.cups}</td><td className="text-right">{formatRp(online.revenue)}</td></tr>
          <tr className="border-t border-slate-200 font-bold"><td className="py-1.5 font-sans">Total (satu target cup)</td><td className="text-right">{offline.orders + online.orders}</td><td className="text-right">{offline.cups + online.cups}</td><td className="text-right">{formatRp(total)}</td></tr>
        </tbody>
      </table>
      <p className="text-slate-500">
        Waste online batal: {wasteOnline.orders} order · HPP {formatRp(wasteOnline.hpp)} + kemasan {formatRp(wasteOnline.packagingCost)} (bukan omzet, dihitung sebagai beban).
      </p>
    </div>
  );
}

export default React.memo(ChannelCompare);
