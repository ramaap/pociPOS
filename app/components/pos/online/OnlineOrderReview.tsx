import React from "react";
import type { OnlinePricingResult, PlatformDTO } from "@/lib/online/types";
import { formatRupiah } from "../types";

interface Props {
  platform: PlatformDTO;
  orderId: string;
  pricing: OnlinePricingResult;
  productNames: Record<string, string>;
}

// Potongan platform sengaja tidak ditampilkan ke kasir.
const OnlineOrderReview = React.memo(function OnlineOrderReview({ platform, orderId, pricing, productNames }: Props) {
  const missing = pricing.missingPriceProductIds;
  return (
    <div className="text-sm space-y-2">
      <div className="font-black text-slate-900">{platform.name} · Order #{orderId}</div>
      {missing.length > 0 && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold text-xs">
          Harga online belum diatur untuk: {missing.map((id) => productNames[id] || id).join(", ")}. Hapus dari keranjang atau atur di backoffice.
        </div>
      )}
      {pricing.droppedPromoItemIds.length > 0 && (
        <div className="p-2 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold">Promo kedai tidak berlaku untuk order online.</div>
      )}
      <ul className="divide-y divide-slate-100">
        {pricing.lines.map((l, i) => (
          <li key={l.cartItemId + i} className="py-1.5 flex justify-between gap-2">
            <span className="text-slate-800 font-semibold">{l.quantity}x {l.productName}</span>
            <span className="font-mono text-slate-900">
              {l.unitPrice < l.listPrice && <s className="text-slate-400 mr-1">{formatRupiah(l.listPrice * l.quantity)}</s>}
              {formatRupiah(l.unitPrice * l.quantity)}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex justify-between font-black text-base pt-2 border-t border-slate-200">
        <span>Total</span>
        <span className="font-mono">{formatRupiah(pricing.total)}</span>
      </div>
      <div className="text-xs font-bold text-violet-700">DIBAYAR VIA {platform.name.toUpperCase()}</div>
    </div>
  );
});

export default OnlineOrderReview;
