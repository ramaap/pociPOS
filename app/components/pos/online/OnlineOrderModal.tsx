import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import type { CartItem } from "../types";
import type { OnlineCartLine, OnlineConfig, OnlinePricingResult, PlatformDTO } from "@/lib/online/types";
import { priceOnlineCart } from "@/lib/online/pricing";
import { isValidOrderId } from "@/lib/online/order-id";
import PlatformPicker from "./PlatformPicker";
import OrderIdKeypad from "./OrderIdKeypad";
import OnlineOrderReview from "./OnlineOrderReview";

export interface OnlineSubmit { platform: PlatformDTO; orderId: string; pricing: OnlinePricingResult; allowDuplicate?: boolean }

interface Props {
  cart: CartItem[];
  config: OnlineConfig;
  submitting: boolean;
  onSubmit: (r: OnlineSubmit) => void;
  onClose: () => void;
}

const toLine = (c: CartItem): OnlineCartLine => ({
  cartItemId: c.id, productId: c.product.id, productName: c.product.name, quantity: c.quantity, sugarLevel: c.sugarLevel,
  sugarBreakdown: c.sugarBreakdown, notes: c.notes, isPromoFree: c.isPromoFree, isPromoVoucher: c.isPromoVoucher, isRedeemedVoucher: c.isRedeemedVoucher,
});

const OnlineOrderModal = React.memo(function OnlineOrderModal({ cart, config, submitting, onSubmit, onClose }: Props) {
  const [platform, setPlatform] = useState<PlatformDTO | null>(null);
  const [step, setStep] = useState<"platform" | "orderId" | "review">("platform");
  const [orderId, setOrderId] = useState("");
  const lines = useMemo(() => cart.map(toLine), [cart]);
  const productNames = useMemo(() => Object.fromEntries(cart.map((c) => [c.product.id, c.product.name])), [cart]);
  const missingByPlatform = useMemo(() => {
    const out: Record<string, number> = {};
    for (const p of config.platforms) out[p.id] = new Set(lines.filter((l) => !l.isPromoFree && !l.isPromoVoucher && !l.isRedeemedVoucher && !config.prices[p.id]?.[l.productId]).map((l) => l.productId)).size;
    return out;
  }, [lines, config]);
  const pricing = useMemo(() => (platform ? priceOnlineCart(lines, platform, config.prices, config.promos) : null), [lines, platform, config]);

  const canSave = !!pricing && !!platform && pricing.missingPriceProductIds.length === 0 && pricing.lines.length > 0 && !submitting;
  return (
    <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-3">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-black text-base text-slate-900">
            {step === "platform" ? "ONLINE ORDER · Pilih platform" : step === "orderId" ? "Order ID (3-6 digit)" : "Cek pesanan"}
          </h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        {step === "platform" && (
          <PlatformPicker platforms={config.platforms} missingByPlatform={missingByPlatform} onPick={(p) => { setPlatform(p); setStep("orderId"); }} />
        )}
        {step === "orderId" && (
          <>
            <OrderIdKeypad value={orderId} onChange={setOrderId} />
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button type="button" onClick={() => setStep("platform")} className="py-3 rounded-xl bg-slate-100 font-extrabold text-slate-700 cursor-pointer">Kembali</button>
              <button type="button" disabled={!isValidOrderId(orderId)} onClick={() => setStep("review")} className="py-3 rounded-xl bg-violet-600 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold cursor-pointer">Lanjut</button>
            </div>
          </>
        )}
        {step === "review" && platform && pricing && (
          <>
            <OnlineOrderReview platform={platform} orderId={orderId} pricing={pricing} productNames={productNames} />
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button type="button" onClick={() => setStep("orderId")} className="py-3 rounded-xl bg-slate-100 font-extrabold text-slate-700 cursor-pointer">Kembali</button>
              <button type="button" disabled={!canSave} onClick={() => onSubmit({ platform, orderId, pricing })} className="py-3 rounded-xl bg-violet-600 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold cursor-pointer">
                {submitting ? "Menyimpan..." : "Simpan Order"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
});

export default OnlineOrderModal;
