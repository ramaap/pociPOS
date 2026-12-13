"use client";

import React from "react";
import { Plus } from "lucide-react";
import {
  GroupedFlavor,
  Product,
  ProductAvailability,
  formatRupiah,
} from "./types";

interface ProductCardProps {
  item: GroupedFlavor;
  availabilityMap: Map<string, ProductAvailability>;
  isShiftClosed: boolean;
  onAddToCart: (product: Product) => void;
}

const DEFAULT_UNAVAILABLE: ProductAvailability = {
  canAdd: false,
  reason: "Menu tidak aktif",
};

const isProdActive = (p?: Product) => Boolean(p && p.active_status !== false);

export const ProductCard = React.memo(function ProductCard({
  item,
  availabilityMap,
  isShiftClosed,
  onAddToCart,
}: ProductCardProps) {
  const { baseName, meta, reguler, jumbo } = item;

  // Produk default untuk kartu single-size (Jumbo atau Reguler atau Topping)
  const activeJumbo = isProdActive(jumbo) ? jumbo : undefined;
  const activeReguler = isProdActive(reguler) ? reguler : undefined;
  const defaultProd = activeJumbo || activeReguler || item.single || jumbo || reguler;
  const checkDefault = defaultProd
    ? availabilityMap.get(defaultProd.id) ?? DEFAULT_UNAVAILABLE
    : DEFAULT_UNAVAILABLE;
  const isSingleSize =
    (!activeReguler && !!activeJumbo) ||
    (!!activeReguler && !activeJumbo) ||
    (!reguler && !jumbo && !!item.single);

  const isDualSize = Boolean(reguler && jumbo && isProdActive(reguler) && isProdActive(jumbo));
  const checkReg = reguler
    ? availabilityMap.get(reguler.id) ?? DEFAULT_UNAVAILABLE
    : DEFAULT_UNAVAILABLE;
  const checkJumbo = jumbo
    ? availabilityMap.get(jumbo.id) ?? DEFAULT_UNAVAILABLE
    : DEFAULT_UNAVAILABLE;

  return (
    <div
      onClick={() => {
        // Seluruh kartu bisa diketuk langsung untuk menu 1 ukuran
        if (isSingleSize && defaultProd && checkDefault.canAdd) {
          onAddToCart(defaultProd);
        }
      }}
      className={`bg-white rounded-2xl p-2.5 sm:p-3 shadow-xs border border-slate-200/90 flex flex-col justify-between relative overflow-hidden select-none group ${
        isSingleSize && checkDefault.canAdd
          ? "cursor-pointer active:scale-[0.98] hover:border-emerald-500"
          : ""
      }`}
    >
      <div>
        {/* Foto Minuman Asli dari Poster Teh Poci */}
        <div className="relative w-full h-32 xs:h-36 sm:h-40 bg-gradient-to-b from-amber-50/70 via-white to-emerald-50/40 rounded-xl overflow-hidden flex items-center justify-center p-2 mb-2 border border-slate-100">
          <img
            src={meta.imageUrl || "/images/products/original_jumbo.png"}
            alt={baseName}
            className="w-full h-full object-cover"
            loading="lazy"
          />
          {/* Badge Kategori & Utama */}
          <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
            <span
              className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase shadow-xs ${meta.badgeBg} ${meta.badgeText}`}
            >
              {meta.category === "original"
                ? "Original"
                : meta.category === "milky"
                ? "Milky"
                : "Fruit"}
            </span>
            {baseName.toLowerCase().includes("jasmine") && (
              <span className="bg-emerald-600 text-white text-[8px] sm:text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-xs">
                ⭐ Utama
              </span>
            )}
          </div>
        </div>

        {/* Judul Minuman (Ukuran Lebih Besar & Tebal untuk Tablet) */}
        <h3
          className="font-extrabold text-sm sm:text-base lg:text-lg text-slate-900 leading-snug line-clamp-2 min-h-[2.6rem] flex items-center mb-1"
          title={baseName}
        >
          {baseName}
        </h3>
      </div>

      {/* Action Area: Dual Size (Jasmine) vs Single Size */}
      {isDualSize && reguler && jumbo ? (
        <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={!checkReg.canAdd}
            onClick={(e) => {
              e.stopPropagation();
              if (checkReg.canAdd) onAddToCart(reguler);
            }}
            title={!checkReg.canAdd ? checkReg.reason : "Tambah Reguler"}
            className={`py-2 px-1.5 rounded-xl font-bold transition flex flex-col items-center justify-center border text-center ${
              !checkReg.canAdd
                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                : "bg-slate-50 hover:bg-emerald-600 hover:text-white text-slate-800 border-slate-200 shadow-2xs active:scale-95 cursor-pointer"
            }`}
          >
            <span className="text-[10px] sm:text-xs font-bold">
              {isShiftClosed
                ? "Reguler (Tutup)"
                : !checkReg.canAdd
                ? reguler.active_status === false
                  ? "Nonaktif"
                  : "Habis"
                : "Reguler"}
            </span>
            <span
              className={`text-[11px] sm:text-xs font-mono font-black ${
                !checkReg.canAdd
                  ? isShiftClosed
                    ? "text-slate-500"
                    : "text-slate-400 line-through"
                  : "text-emerald-800 hover:text-white"
              }`}
            >
              {formatRupiah(reguler.price)}
            </span>
          </button>

          <button
            type="button"
            disabled={!checkJumbo.canAdd}
            onClick={(e) => {
              e.stopPropagation();
              if (checkJumbo.canAdd) onAddToCart(jumbo);
            }}
            title={!checkJumbo.canAdd ? checkJumbo.reason : "Tambah Jumbo"}
            className={`py-2 px-1.5 rounded-xl font-bold transition flex flex-col items-center justify-center border text-center ${
              !checkJumbo.canAdd
                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                : "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-xs active:scale-95 cursor-pointer"
            }`}
          >
            <span className="text-[10px] sm:text-xs font-bold">
              {isShiftClosed
                ? "Jumbo (Tutup)"
                : !checkJumbo.canAdd
                ? jumbo.active_status === false
                  ? "Nonaktif"
                  : "Habis"
                : "Jumbo"}
            </span>
            <span
              className={`text-[11px] sm:text-xs font-mono font-black ${
                !checkJumbo.canAdd
                  ? isShiftClosed
                    ? "text-slate-500"
                    : "text-slate-300 line-through"
                  : "text-white"
              }`}
            >
              {formatRupiah(jumbo.price)}
            </span>
          </button>
        </div>
      ) : (
        // Single Size (Semua varian rasa jumbo & topping)
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
          <div>
            <span
              className={`text-xs xs:text-sm sm:text-base font-mono font-black ${
                !checkDefault.canAdd
                  ? isShiftClosed
                    ? "text-slate-500"
                    : "text-slate-400 line-through"
                  : "text-emerald-900"
              }`}
            >
              {defaultProd ? formatRupiah(defaultProd.price) : "-"}
            </span>
          </div>
          <button
            type="button"
            disabled={!checkDefault.canAdd}
            onClick={(e) => {
              e.stopPropagation();
              if (defaultProd && checkDefault.canAdd) onAddToCart(defaultProd);
            }}
            title={!checkDefault.canAdd ? checkDefault.reason : "Pesan Menu"}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center gap-1 shadow-2xs ${
              !checkDefault.canAdd
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60"
                : "bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95 cursor-pointer"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {isShiftClosed
                ? "Shift Tutup"
                : !checkDefault.canAdd
                ? defaultProd?.active_status === false
                  ? "Nonaktif"
                  : "Habis"
                : "Pesan"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
});
