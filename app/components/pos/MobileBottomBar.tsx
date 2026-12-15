import React from "react";
import { ChevronUp, ShoppingBag } from "lucide-react";
import { formatRupiah } from "./types";
import OrderActionButtons from "./online/OrderActionButtons";

interface Props {
  totalAmount: number;
  totalCupsCount: number;
  isMobileCartOpen: boolean;
  onToggleCart: () => void;
  disabled: boolean;
  onOnlineOrder: () => void;
  onPayInStore: () => void;
}

// Bar bawah mobile/tablet (< lg): ringkasan keranjang + tombol aksi order.
const MobileBottomBar = React.memo(function MobileBottomBar({ totalAmount, totalCupsCount, isMobileCartOpen, onToggleCart, disabled, onOnlineOrder, onPayInStore }: Props) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-sm p-2.5 sm:p-3 block lg:hidden">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        <button type="button" onClick={onToggleCart} className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer active:scale-95 transition">
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <ShoppingBag className="w-5 h-5" />
            </div>
            {totalCupsCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow">
                {totalCupsCount}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 font-mono font-black text-sm sm:text-base text-slate-900">
              <span>{formatRupiah(totalAmount)}</span>
              <ChevronUp className={`w-4 h-4 text-slate-400 transition-transform ${isMobileCartOpen ? "rotate-180" : ""}`} />
            </div>
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 truncate">
              {totalCupsCount > 0 ? `${totalCupsCount} cup · Ketuk lihat rincian` : "Keranjang kosong · Sentuh menu"}
            </p>
          </div>
        </button>
        <OrderActionButtons size="sm" disabled={disabled} onOnlineOrder={onOnlineOrder} onPayInStore={onPayInStore} />
      </div>
    </div>
  );
});

export default MobileBottomBar;
