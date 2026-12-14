"use client";

import React from "react";
import {
  ShoppingBag,
  Trash2,
  ChevronDown,
  Minus,
  Plus,
  Banknote,
  QrCode,
} from "lucide-react";
import { CartItem, Product, formatRupiah } from "./types";

interface MobileCartDrawerProps {
  outletCode?: string;
  cart: CartItem[];
  splitSugarItemIds: Set<string>;
  onClose: () => void;
  onToggleSplitSugar: (cartId: string, split: boolean) => void;
  onClearCart: () => void;
  onUpdateQuantity: (cartId: string, delta: number) => void;
  onRemoveItem: (cartId: string) => void;
  onUpdateSugarBreakdown: (
    cartId: string,
    level: "normal" | "less" | "tawar",
    delta: number
  ) => void;
  onSetSingleSugarLevel: (
    cartId: string,
    level: "normal" | "less" | "tawar"
  ) => void;
  onUpdateItemNotes: (cartId: string, notes: string) => void;
  formatProductName: (name: string) => string;
  getEffectiveItemPrice: (item: {
    id?: string;
    product: Product;
    isPromoFree?: boolean;
  }) => number;
  renderPromoFulfillmentControls: (item: CartItem) => React.ReactNode;
  promoCodeInput: string;
  onPromoCodeInputChange: (value: string) => void;
  onApplyPromoCode: () => void;
  promoMessage: { type: "success" | "error"; text: string } | null;
  totalCupsCount: number;
  totalAmount: number;
  onPayCash: () => void;
  onPayQris: () => void;
}

// Laci keranjang mobile/tablet (< lg), dirender hanya saat dibuka
export const MobileCartDrawer = React.memo(function MobileCartDrawer({
  outletCode,
  cart,
  splitSugarItemIds,
  onClose,
  onToggleSplitSugar,
  onClearCart,
  onUpdateQuantity,
  onRemoveItem,
  onUpdateSugarBreakdown,
  onSetSingleSugarLevel,
  onUpdateItemNotes,
  formatProductName,
  getEffectiveItemPrice,
  renderPromoFulfillmentControls,
  promoCodeInput,
  onPromoCodeInputChange,
  onApplyPromoCode,
  promoMessage,
  totalCupsCount,
  totalAmount,
  onPayCash,
  onPayQris,
}: MobileCartDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 block lg:hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/75 transition-opacity animate-in fade-in"
      />

      {/* Drawer Container */}
      <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-3xl shadow-sm border-t border-slate-200 max-h-[85vh] flex flex-col">
        {/* Drawer Header */}
        <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-700" />
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              Pesanan Aktif ({outletCode})
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">
              {totalCupsCount} cup
            </span>
          </div>
          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer mr-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Kosongkan</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body (Items List) */}
        <div className="p-3.5 sm:p-4 overflow-y-auto flex-1 space-y-2.5">
          {cart.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <ShoppingBag className="w-10 h-10 mx-auto stroke-1 text-slate-300 mb-1.5" />
              <p className="text-sm font-bold text-slate-600">Keranjang masih kosong</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Sentuh menu minuman atau masukkan voucher di bawah
              </p>
            </div>
          ) : (
            cart.map((item) => {
              const b = item.sugarBreakdown || {
                normal: item.sugarLevel === "normal" ? item.quantity : 0,
                less: item.sugarLevel === "less" ? item.quantity : 0,
                tawar: item.sugarLevel === "tawar" ? item.quantity : 0,
              };
              const isMixed = [b.normal, b.less, b.tawar].filter((v) => v > 0).length > 1;
              const showStepper = isMixed || splitSugarItemIds.has(item.id);

              return (
                <div
                  key={item.id}
                  className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-2"
                >
                  {/* Baris 1: Nama Produk & Stepper Qty */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                          {formatProductName(item.product.name)}
                        </h4>
                        {item.isRedeemedVoucher ? (
                          <span className="px-1.5 py-0.2 rounded text-[8.5px] font-black bg-emerald-700 text-white shrink-0">
                            🎟️ KLAIM VOUCHER
                          </span>
                        ) : item.isPromoVoucher ? (
                          <span className="px-1.5 py-0.2 rounded text-[8.5px] font-black bg-amber-600 text-white shrink-0">
                            🎟️ VOUCHER STRUK
                          </span>
                        ) : item.isPromoFree ? (
                          <span className="px-1.5 py-0.2 rounded text-[8.5px] font-black bg-amber-500 text-white shrink-0">
                            PROMO GRATIS
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[11px] font-mono mt-0.5">
                        {item.isPromoFree ? (
                          <>
                            <span className="line-through text-slate-400 mr-1 text-[11px]">{formatRupiah(item.product.price)}</span>
                            <span className="text-emerald-700 font-black">
                              {item.isPromoVoucher ? "Rp 0 (VOUCHER)" : item.isRedeemedVoucher ? "Rp 0 (KLAIM)" : "Rp 0 (GRATIS)"}
                            </span>
                          </>
                        ) : getEffectiveItemPrice(item) < item.product.price ? (
                          item.quantity > 1 ? (
                            <span className="text-amber-700 font-black">
                              1x {formatRupiah(4000)} (TEBUS MURAH) + {item.quantity - 1}x {formatRupiah(item.product.price)}
                            </span>
                          ) : (
                            <>
                              <span className="line-through text-slate-400 mr-1 text-[11px]">{formatRupiah(item.product.price)}</span>
                              <span className="text-amber-700 font-black">{formatRupiah(getEffectiveItemPrice(item))} (TEBUS MURAH)</span>
                            </>
                          )
                        ) : (
                          <span className="text-emerald-700 font-semibold">{formatRupiah(item.product.price)}</span>
                        )}
                      </div>
                      {renderPromoFulfillmentControls(item)}
                    </div>

                    {/* Stepper Jumlah Cup & Tombol Hapus */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="w-6 h-6 rounded flex items-center justify-center bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 active:scale-90 transition font-black cursor-pointer shadow-2xs"
                        >
                          <Minus className="w-3 h-3 stroke-[2.5]" />
                        </button>
                        <span className="w-5 text-center font-mono font-black text-xs text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.isPromoFree}
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="w-6 h-6 rounded flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white active:scale-90 transition font-black cursor-pointer shadow-2xs disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3 stroke-[2.5]" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Baris 2: Pemilih Level Gula (termasuk bonus promo fisik) */}
                  {!item.product.name.includes("Topping") && !item.isPromoVoucher && (
                    <div className="pt-1.5 border-t border-slate-100">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-600 font-bold">Porsi Gula:</span>
                        {showStepper ? (
                          <button
                            type="button"
                            onClick={() => {
                              onToggleSplitSugar(item.id, false);
                              onSetSingleSugarLevel(item.id, item.sugarLevel || "normal");
                            }}
                            className="text-xs text-slate-600 hover:text-slate-800 font-extrabold underline cursor-pointer"
                          >
                            Samakan Semua
                          </button>
                        ) : item.quantity > 1 ? (
                          <button
                            type="button"
                            onClick={() => onToggleSplitSugar(item.id, true)}
                            className="text-xs text-emerald-700 hover:text-emerald-900 font-extrabold underline cursor-pointer"
                          >
                            + Bagi Porsi?
                          </button>
                        ) : null}
                      </div>

                      {showStepper ? (
                        /* Multi-Counter Stepper untuk Porsi Campur */
                        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                          {/* Normal */}
                          <div className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${b.normal > 0 ? "bg-white border-emerald-300 shadow-2xs" : "bg-white/60 border-slate-200 opacity-60"}`}>
                            <span className={`text-[10px] font-black leading-tight ${b.normal > 0 ? "text-emerald-800" : "text-slate-500"}`}>Normal</span>
                            <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">{item.product.name.toLowerCase().includes("reguler") ? "40ml" : "50ml"}</span>
                            <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={b.normal === 0}
                                onClick={() => onUpdateSugarBreakdown(item.id, "normal", -1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                              <span className={`font-mono font-black text-xs ${b.normal > 0 ? "text-emerald-700" : "text-slate-400"}`}>{b.normal}</span>
                              <button
                                type="button"
                                disabled={b.normal >= item.quantity || (b.less === 0 && b.tawar === 0)}
                                onClick={() => onUpdateSugarBreakdown(item.id, "normal", 1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white transition font-black cursor-pointer shadow-2xs disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                            </div>
                          </div>
                          {/* Less */}
                          <div className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${b.less > 0 ? "bg-white border-amber-300 shadow-2xs" : "bg-white/60 border-slate-200 opacity-60"}`}>
                            <span className={`text-[10px] font-black leading-tight ${b.less > 0 ? "text-amber-800" : "text-slate-500"}`}>Less</span>
                            <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">20ml</span>
                            <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={b.less === 0}
                                onClick={() => onUpdateSugarBreakdown(item.id, "less", -1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                              <span className={`font-mono font-black text-xs ${b.less > 0 ? "text-amber-700" : "text-slate-400"}`}>{b.less}</span>
                              <button
                                type="button"
                                disabled={b.less >= item.quantity || (b.normal === 0 && b.tawar === 0)}
                                onClick={() => onUpdateSugarBreakdown(item.id, "less", 1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-amber-500 hover:bg-amber-600 text-white transition font-black cursor-pointer shadow-2xs disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                            </div>
                          </div>
                          {/* Tawar */}
                          <div className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${b.tawar > 0 ? "bg-white border-slate-400 shadow-2xs" : "bg-white/60 border-slate-200 opacity-60"}`}>
                            <span className={`text-[10px] font-black leading-tight ${b.tawar > 0 ? "text-slate-900" : "text-slate-500"}`}>Tawar</span>
                            <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">0ml</span>
                            <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={b.tawar === 0}
                                onClick={() => onUpdateSugarBreakdown(item.id, "tawar", -1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                              <span className={`font-mono font-black text-xs ${b.tawar > 0 ? "text-slate-900" : "text-slate-400"}`}>{b.tawar}</span>
                              <button
                                type="button"
                                disabled={b.tawar >= item.quantity || (b.normal === 0 && b.less === 0)}
                                onClick={() => onUpdateSugarBreakdown(item.id, "tawar", 1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-slate-700 hover:bg-slate-800 text-white transition font-black cursor-pointer shadow-2xs disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Segmented 1-Row Toggle Ringkas */
                        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => onSetSingleSugarLevel(item.id, "normal")}
                            className={`py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                              item.sugarLevel === "normal"
                                ? "bg-white text-emerald-800 shadow-2xs border border-emerald-300 font-black"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            <span>Normal</span>
                            <span className="text-[8.5px] opacity-70 font-mono">{item.product.name.toLowerCase().includes("reguler") ? "40ml" : "50ml"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetSingleSugarLevel(item.id, "less")}
                            className={`py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                              item.sugarLevel === "less"
                                ? "bg-white text-amber-800 shadow-2xs border border-amber-300 font-black"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            <span>Less</span>
                            <span className="text-[8.5px] opacity-70 font-mono">20ml</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetSingleSugarLevel(item.id, "tawar")}
                            className={`py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                              item.sugarLevel === "tawar"
                                ? "bg-white text-slate-900 shadow-2xs border border-slate-400 font-black"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            <span>Tawar</span>
                            <span className="text-[8.5px] opacity-70 font-mono">0ml</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Baris 3: Catatan Khusus */}
                  {!item.isPromoFree && (
                    <div className="pt-1">
                      <input
                        type="text"
                        placeholder="Catatan khusus (cth: es sedikit, pisah cup)..."
                        value={item.notes || ""}
                        onChange={(e) => onUpdateItemNotes(item.id, e.target.value)}
                        className="w-full px-2 py-1 text-[10px] bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer (Promo + Checkout) */}
        <div className="p-3.5 sm:p-4 border-t border-slate-100 bg-slate-50/80 shrink-0 space-y-2.5">
          {/* Promo input row */}
          <div className="flex gap-1.5">
            <input
              type="text"
              placeholder="Kode Diskon / Voucher (cth: A7K9P2)"
              value={promoCodeInput}
              onChange={(e) => onPromoCodeInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onApplyPromoCode();
                }
              }}
              className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg uppercase font-mono font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
            />
            <button
              type="button"
              onClick={() => onApplyPromoCode()}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer shrink-0"
            >
              Terapkan
            </button>
          </div>
          {promoMessage && (
            <p className={`text-[10px] font-bold ${promoMessage.type === "success" ? "text-emerald-700" : "text-rose-600"}`}>
              {promoMessage.text}
            </p>
          )}

          {/* Total Tagihan */}
          <div className="flex justify-between items-center pt-1 border-t border-slate-200">
            <span className="text-xs text-slate-600 font-semibold">
              Total ({totalCupsCount} cup):
            </span>
            <span className="text-lg font-black text-emerald-800 font-mono">
              {formatRupiah(totalAmount)}
            </span>
          </div>

          {/* Tombol Bayar */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                onClose();
                onPayCash();
              }}
              className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl shadow-md text-xs sm:text-sm flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
            >
              <Banknote className="w-4 h-4 text-emerald-400" />
              <span>Bayar Tunai</span>
            </button>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                onClose();
                onPayQris();
              }}
              className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl shadow-md text-xs sm:text-sm flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-white" />
              <span>Bayar QRIS</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
