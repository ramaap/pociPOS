import React from "react";
import { Bike, Store } from "lucide-react";

interface Props {
  disabled: boolean;
  onOnlineOrder: () => void;
  onPayInStore: () => void;
  size?: "sm" | "lg";
}

const OrderActionButtons = React.memo(function OrderActionButtons({ disabled, onOnlineOrder, onPayInStore, size = "lg" }: Props) {
  const pad = size === "sm" ? "px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm" : "py-2.5 sm:py-3 px-3 text-xs sm:text-sm";
  const base = `${pad} text-white font-extrabold rounded-xl shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed disabled:shadow-none`;
  return (
    <div className={size === "sm" ? "flex items-center gap-1.5 shrink-0" : "grid grid-cols-2 gap-2"}>
      <button type="button" disabled={disabled} onClick={onOnlineOrder} className={`${base} bg-violet-600 hover:bg-violet-700`}>
        <Bike className="w-4 h-4" />
        <span>ONLINE ORDER</span>
      </button>
      <button type="button" disabled={disabled} onClick={onPayInStore} className={`${base} bg-emerald-600 hover:bg-emerald-700`}>
        <Store className="w-4 h-4" />
        <span>BAYAR DI KEDAI</span>
      </button>
    </div>
  );
});

export default OrderActionButtons;
