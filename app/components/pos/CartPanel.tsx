"use client";

import React from "react";
import {
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  Banknote,
  QrCode,
} from "lucide-react";
import { CartItem, Product, formatRupiah } from "./types";

interface CartPanelProps {
  outletCode?: string;
  cart: CartItem[];
  splitSugarItemIds: Set<string>;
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
  isPromoApplied: boolean;
  promoCampaign: {
    end_at?: string | null;
    status?: string;
  };
  flavoredTeaCount: number;
  isFruitTebusActive: boolean;
  hasFruitTeaInCart: boolean;
  isEsTehJumbo: (p: Product) => boolean;
  promoCodeInput: string;
  onPromoCodeInputChange: (value: string) => void;
  onApplyPromoCode: () => void;
  promoMessage: { type: "success" | "error"; text: string } | null;
  totalCupsCount: number;
  totalAmount: number;
  onPayCash: () => void;
  onPayQris: () => void;
}

export const CartPanel = React.memo(function CartPanel({
  outletCode,
  cart,
  splitSugarItemIds,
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
  isPromoApplied,
  promoCampaign,
  flavoredTeaCount,
  isFruitTebusActive,
  hasFruitTeaInCart,
  isEsTehJumbo,
  promoCodeInput,
  onPromoCodeInputChange,
  onApplyPromoCode,
  promoMessage,
  totalCupsCount,
  totalAmount,
  onPayCash,
  onPayQris,
}: CartPanelProps) {
  return (
    <div className="hidden lg:flex lg:col-span-4 flex-col lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3.5 sm:p-4 flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Header: Pesanan Aktif */}
        <div className="shrink-0 flex items-center justify-between pb-2.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-700" />
            <h2 className="font-bold text-slate-900 text-sm sm:text-base">
              Pesanan Aktif ({outletCode})
            </h2>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>

        {/* Cart List - Dynamic Flex-1 Height (Memanjang Otomatis Sesuai Tinggi Layar, Tidak Terpotong) */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 py-1 space-y-2 mt-2">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-12 text-center text-slate-400">
              <ShoppingBag className="w-10 h-10 stroke-1 text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-600">Keranjang masih kosong</p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Sentuh menu minuman untuk menambahkan cup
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
                  className="p-2.5 bg-slate-50/90 rounded-xl border border-slate-200/90 space-y-1.5 transition-all"
                >
                  {/* Baris 1: Nama Produk, Tag Promo & Stepper Qty */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <h4 className="font-extrabold text-xs text-slate-900 truncate">
                          {formatProductName(item.product.name)}
                        </h4>
                        {item.isRedeemedVoucher ? (
                          <span className="px-1.5 py-0.2 rounded text-[8px] font-black bg-emerald-700 text-white shrink-0">
                            🎟️ KLAIM VOUCHER
                          </span>
                        ) : item.isPromoVoucher ? (
                          <span className="px-1.5 py-0.2 rounded text-[8px] font-black bg-amber-600 text-white shrink-0">
                            🎟️ VOUCHER STRUK
                          </span>
                        ) : item.isPromoFree ? (
                          <span className="px-1.5 py-0.2 rounded text-[8px] font-black bg-amber-500 text-white shrink-0">
                            PROMO GRATIS
                          </span>
                        ) : null}
                      </div>

                      <div className="text-[11px] font-mono mt-0.5">
                        {item.isPromoFree ? (
                          <>
                            <span className="line-through text-slate-400 mr-1 text-[11px]">
                              {formatRupiah(item.product.price)}
                            </span>
                            <span className="text-emerald-700 font-black">
                              {item.isPromoVoucher
                                ? "Rp 0 (VOUCHER)"
                                : item.isRedeemedVoucher
                                ? "Rp 0 (KLAIM)"
                                : "Rp 0 (GRATIS)"}
                            </span>
                          </>
                        ) : getEffectiveItemPrice(item) < item.product.price ? (
                          item.quantity > 1 ? (
                            <span className="text-amber-700 font-black">
                              1x {formatRupiah(4000)} (TEBUS MURAH) + {item.quantity - 1}x{" "}
                              {formatRupiah(item.product.price)}
                            </span>
                          ) : (
                            <>
                              <span className="line-through text-slate-400 mr-1 text-[11px]">
                                {formatRupiah(item.product.price)}
                              </span>
                              <span className="text-amber-700 font-black">
                                {formatRupiah(getEffectiveItemPrice(item))} (TEBUS MURAH)
                              </span>
                            </>
                          )
                        ) : (
                          <span className="text-emerald-700 font-semibold">
                            {formatRupiah(item.product.price)}
                          </span>
                        )}
                      </div>
                      {renderPromoFulfillmentControls(item)}
                    </div>

                    {/* Stepper Jumlah Cup & Tombol Hapus */}
                    <div className="flex items-center gap-1 shrink-0">
                      <div className="flex items-center gap-0.5 bg-white p-0.5 rounded-lg border border-slate-200">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="w-5 h-5 rounded flex items-center justify-center bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-600 active:scale-90 transition font-black cursor-pointer"
                          title="Kurangi 1 cup"
                        >
                          <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                        </button>
                        <span className="w-4 text-center font-mono font-black text-xs text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.isPromoFree}
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="w-5 h-5 rounded flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white active:scale-90 transition font-black cursor-pointer shadow-2xs disabled:opacity-40"
                          title="Tambah 1 cup"
                        >
                          <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Hapus produk ini dari keranjang"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Porsi Gula Segmented Toggle (Ultra Ringkas 1 Baris - termasuk bonus promo fisik) */}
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
                          <div
                            className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${
                              b.normal > 0
                                ? "bg-white border-emerald-300 shadow-2xs"
                                : "bg-white/60 border-slate-200 opacity-60"
                            }`}
                          >
                            <span
                              className={`text-[10px] font-black leading-tight ${
                                b.normal > 0 ? "text-emerald-800" : "text-slate-500"
                              }`}
                            >
                              Normal
                            </span>
                            <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">
                              {item.product.name.toLowerCase().includes("reguler")
                                ? "40ml"
                                : "50ml"}
                            </span>
                            <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={b.normal === 0}
                                onClick={() => onUpdateSugarBreakdown(item.id, "normal", -1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                              <span
                                className={`font-mono font-black text-xs ${
                                  b.normal > 0 ? "text-emerald-700" : "text-slate-400"
                                }`}
                              >
                                {b.normal}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  b.normal >= item.quantity || (b.less === 0 && b.tawar === 0)
                                }
                                onClick={() => onUpdateSugarBreakdown(item.id, "normal", 1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white transition font-black cursor-pointer shadow-2xs disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                            </div>
                          </div>
                          {/* Less */}
                          <div
                            className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${
                              b.less > 0
                                ? "bg-white border-amber-300 shadow-2xs"
                                : "bg-white/60 border-slate-200 opacity-60"
                            }`}
                          >
                            <span
                              className={`text-[10px] font-black leading-tight ${
                                b.less > 0 ? "text-amber-800" : "text-slate-500"
                              }`}
                            >
                              Less
                            </span>
                            <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">
                              20ml
                            </span>
                            <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={b.less === 0}
                                onClick={() => onUpdateSugarBreakdown(item.id, "less", -1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                              <span
                                className={`font-mono font-black text-xs ${
                                  b.less > 0 ? "text-amber-700" : "text-slate-400"
                                }`}
                              >
                                {b.less}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  b.less >= item.quantity || (b.normal === 0 && b.tawar === 0)
                                }
                                onClick={() => onUpdateSugarBreakdown(item.id, "less", 1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-amber-500 hover:bg-amber-600 text-white transition font-black cursor-pointer shadow-2xs disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                            </div>
                          </div>
                          {/* Tawar */}
                          <div
                            className={`flex flex-col items-center justify-between p-1 rounded-lg border transition ${
                              b.tawar > 0
                                ? "bg-white border-slate-400 shadow-2xs"
                                : "bg-white/60 border-slate-200 opacity-60"
                            }`}
                          >
                            <span
                              className={`text-[10px] font-black leading-tight ${
                                b.tawar > 0 ? "text-slate-900" : "text-slate-500"
                              }`}
                            >
                              Tawar
                            </span>
                            <span className="text-[8.5px] text-slate-400 font-mono mb-0.5">
                              0ml
                            </span>
                            <div className="flex items-center gap-1 w-full justify-between pt-0.5 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={b.tawar === 0}
                                onClick={() => onUpdateSugarBreakdown(item.id, "tawar", -1)}
                                className="w-5 h-5 rounded flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 disabled:opacity-30 transition font-black cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                              <span
                                className={`font-mono font-black text-xs ${
                                  b.tawar > 0 ? "text-slate-900" : "text-slate-400"
                                }`}
                              >
                                {b.tawar}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  b.tawar >= item.quantity || (b.normal === 0 && b.less === 0)
                                }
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
                            <span className="text-[8.5px] opacity-70 font-mono">
                              {item.product.name.toLowerCase().includes("reguler")
                                ? "40ml"
                                : "50ml"}
                            </span>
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

                  {/* Kolom Catatan Permintaan Khusus */}
                  {!item.isPromoFree && (
                    <div className="pt-1">
                      <input
                        type="text"
                        placeholder="Catatan khusus (cth: es sedikit, pisah cup)..."
                        value={item.notes || ""}
                        onChange={(e) => onUpdateItemNotes(item.id, e.target.value)}
                        className="w-full px-2 py-0.5 text-[10px] bg-white border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Banner Promo Otomatis & Input Voucher/Diskon (Selalu Tampil, Termasuk Saat Keranjang Kosong) */}
        <div className="shrink-0 pt-2 border-t border-slate-100 space-y-1.5">
          {isPromoApplied ? (
            <div className="p-2 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-300 rounded-xl flex items-center justify-between text-xs text-emerald-900 font-bold shadow-2xs">
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-sm">🎉</span>
                <div className="truncate">
                  <span className="truncate">
                    Promo: Gratis{" "}
                    {cart.find((i) => i.isPromoFree && !i.isRedeemedVoucher)?.quantity || 1} Teh
                    Ori Jumbo!
                  </span>
                  {promoCampaign?.end_at && (
                    <span className="text-[9px] text-emerald-700 font-semibold block truncate">
                      ⏳ Batas:{" "}
                      {new Date(promoCampaign.end_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black shrink-0">
                Otomatis Aktif
              </span>
            </div>
          ) : cart.length > 0 ? (
            promoCampaign.status === "expired" ? (
              <div className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] text-slate-500 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span>⏳</span>
                  <span>Promo Beli 2 Gratis 1 Telah Berakhir</span>
                </span>
                <span className="text-[9px] font-bold text-slate-400">Periode Selesai</span>
              </div>
            ) : promoCampaign.status === "scheduled" ? (
              <div className="p-1.5 bg-amber-50 border border-amber-200 rounded-xl text-[10px] text-amber-900 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span>⏳</span>
                  <span>Promo Beli 2 Gratis 1 Segera Dimulai</span>
                </span>
                <span className="text-[9px] font-bold text-amber-700">Terjadwal</span>
              </div>
            ) : promoCampaign.status === "inactive" ? (
              <div className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] text-slate-400 flex items-center justify-between">
                <span>Promo Otomatis Beli 2 Gratis 1: Nonaktif</span>
                <span className="text-[9px] font-bold text-slate-400">Admin OFF</span>
              </div>
            ) : flavoredTeaCount === 1 ? (
              <div className="p-2 bg-amber-50 border border-amber-200 rounded-xl text-[10px] text-amber-900 font-medium flex items-center gap-1.5">
                <span className="text-sm shrink-0">💡</span>
                <span>
                  Tambah <strong>1 Teh Varian Rasa</strong> lagi untuk dapat bonus{" "}
                  <strong>1 Teh Ori Jumbo GRATIS</strong>!
                </span>
              </div>
            ) : (
              <div className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] text-slate-500 flex items-center justify-between">
                <div>
                  <span>Promo: Beli 2 Varian Rasa Gratis 1 Teh Ori Jumbo</span>
                  {promoCampaign?.end_at && (
                    <span className="text-[9px] text-slate-400 block font-normal">
                      Batas:{" "}
                      {new Date(promoCampaign.end_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
                <span className="font-bold text-slate-700">({flavoredTeaCount}/2 Cup)</span>
              </div>
            )
          ) : (
            <div className="p-2 bg-emerald-50/80 border border-emerald-200/90 rounded-xl flex items-center justify-between text-xs text-emerald-950 font-bold">
              <span className="flex items-center gap-1.5 truncate">
                <span className="text-sm">🎟️</span>
                <span className="truncate">Punya Voucher Promo Struk / Diskon?</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-black shrink-0">
                Klaim Gratis
              </span>
            </div>
          )}

          {isFruitTebusActive && hasFruitTeaInCart && (
            <div className="p-2 bg-amber-50 border border-amber-300 rounded-xl text-[10px] text-amber-950 font-bold flex items-center gap-1.5">
              <span className="text-sm shrink-0">🍹</span>
              <span>
                {cart.some((i) => !i.isPromoFree && isEsTehJumbo(i.product))
                  ? "Tebus Murah Aktif: Es Teh Jumbo dipotong jadi Rp 4.000!"
                  : "Ada Fruit Tea! Tambahkan Es Teh Jumbo cuma Rp 4.000."}
              </span>
            </div>
          )}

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
              onClick={onApplyPromoCode}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer shrink-0"
            >
              Terapkan
            </button>
          </div>
          {promoMessage && (
            <p
              className={`text-xs font-bold ${
                promoMessage.type === "success" ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {promoMessage.text}
            </p>
          )}
        </div>

        {/* Cart Summary & Checkout Action */}
        <div className="shrink-0 pt-2.5 border-t border-slate-100">
          <div className="space-y-1 mb-2.5">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Total Cup Minuman</span>
              <span className="font-mono font-bold text-slate-800">
                {totalCupsCount} cup
              </span>
            </div>
            <div className="flex justify-between text-sm sm:text-base font-extrabold text-slate-900">
              <span>Total Tagihan:</span>
              <span className="text-lg sm:text-xl font-black text-emerald-800 font-mono">
                {formatRupiah(totalAmount)}
              </span>
            </div>
          </div>

          {/* Payment Actions Slot: siap diganti ONLINE ORDER / BAYAR DI KEDAI */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={onPayCash}
              className="py-2.5 sm:py-3 px-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl shadow-sm disabled:shadow-none flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
            >
              <Banknote className="w-4 h-4 text-emerald-400" />
              <span>Bayar Tunai</span>
            </button>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={onPayQris}
              className="py-2.5 sm:py-3 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl shadow-sm disabled:shadow-none flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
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
