"use client";

import React, { useState } from "react";
import type { ReceiptData } from "@/lib/escpos-printer";
import { formatRupiah } from "../types";

type Props = {
  receipt: ReceiptData & { online: NonNullable<ReceiptData["online"]> };
  formatProductName: (name: string) => string;
};

// Preview struk online: ID besar paling atas, tanpa Cash/voucher walk-in/potongan platform.
function OnlineReceiptPreview({ receipt: r, formatProductName }: Props) {
  const [logoFailed, setLogoFailed] = useState(false);
  const name = r.online.platformName;
  const d = new Date(r.timestamp);
  return (
    <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-4 text-left font-mono text-[11px] text-slate-800 shadow-inner relative select-none">
      <div className="text-center pb-2 border-b border-dashed border-slate-300">
        <p className="text-4xl font-black text-slate-950 leading-none mb-2">#{r.online.orderId}</p>
        <div className="flex items-center justify-center gap-3 mb-1.5">
          <img src="/logo-struk-128.png" alt="Logo Teh Poci" className="w-14 h-14 object-contain" />
          {r.online.logoUrl && !logoFailed ? (
            <img src={r.online.logoUrl} alt={name} className="h-14 max-w-[40%] object-contain" onError={() => setLogoFailed(true)} />
          ) : (
            <span className="font-black text-lg uppercase text-slate-900">{name}</span>
          )}
        </div>
        <p className="font-black text-xs text-slate-900">PESANAN ONLINE - {name.toUpperCase()}</p>
        <p className="text-[10px] text-slate-700 font-bold mt-1">{r.outletName}</p>
        {r.outletAddress && <p className="text-[9px] text-slate-500">{r.outletAddress}</p>}
      </div>

      <div className="py-2 border-b border-dashed border-slate-300 text-[10px] space-y-0.5 text-slate-600">
        <div className="flex justify-between"><span>No. Nota:</span><span className="font-bold text-slate-900">{r.orderId}</span></div>
        <div className="flex justify-between">
          <span>Waktu:</span>
          <span>{d.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" })} {d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
      </div>

      <div className="py-2 border-b border-dashed border-slate-300 space-y-1.5">
        {r.items.map((item, idx) => (
          <div key={idx} className="space-y-0.5">
            <div className="font-bold text-slate-900">{formatProductName(item.name)}</div>
            {item.notes && <div className="text-[10px] text-amber-900 font-sans italic">* Catatan: {item.notes}</div>}
            <div className="flex justify-between text-slate-600 text-[10px]">
              <span>{item.quantity} x {formatRupiah(item.price)}</span>
              <span className="font-bold text-slate-800">{formatRupiah(item.subtotal)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="py-2 space-y-1 text-slate-700">
        <div className="flex justify-between font-black text-xs text-slate-950"><span>TOTAL AKHIR:</span><span>{formatRupiah(r.totalAmount)}</span></div>
        <div className="flex justify-between text-[10px]"><span>DIBAYAR VIA:</span><span className="font-bold text-emerald-800">{name.toUpperCase()} (LUNAS)</span></div>
        {r.isOffline && <div className="flex justify-between text-[10px] text-amber-700 font-bold"><span>STATUS:</span><span>[TERCATAT OFFLINE]</span></div>}
      </div>

      <div className="pt-2 border-t border-dashed border-slate-300 text-center text-[9px] text-slate-500 space-y-0.5">
        <p className="font-medium">Terima Kasih Atas Kunjungan Anda! ^_^</p>
        <p className="text-[8px] text-slate-400">Follow IG: @yatehpoci</p>
      </div>
    </div>
  );
}

export default React.memo(OnlineReceiptPreview);
