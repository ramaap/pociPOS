"use client";

import React from "react";
import { CheckCircle2, X } from "lucide-react";

export interface PremixAlertItem {
  type: "jasmine" | "vanilla";
  label: string;
  availableMl: number;
  jumboLeft: number;
  regulerLeft: number;
  isLow: boolean;
  isCritical: boolean;
}

interface StockAlertBannersProps {
  stockAlertMessage: string | null;
  onDismissStockAlert: () => void;
  brewSuccessToast: string | null;
  onDismissBrewSuccess: () => void;
  sugarSuccessToast: string | null;
  onDismissSugarSuccess: () => void;
  isBrewAlertDismissed: boolean;
  onDismissBrewAlert: () => void;
  premixAlerts: PremixAlertItem[];
  onOpenBrewConfirm: (type: "jasmine" | "vanilla") => void;
  onOpenBrewModal: () => void;
  isSugarAlertDismissed: boolean;
  onDismissSugarAlert: () => void;
  isGulaLow: boolean;
  isGulaCritical: boolean;
  availableGulaStockMl: number;
  gulaJumboCupsLeft: number;
  isSugarRefilling: boolean;
  onPromptSugarRefill: (ml: number) => void;
  onOpenSugarModal: () => void;
}

export const StockAlertBanners = React.memo(function StockAlertBanners({
  stockAlertMessage,
  onDismissStockAlert,
  brewSuccessToast,
  onDismissBrewSuccess,
  sugarSuccessToast,
  onDismissSugarSuccess,
  isBrewAlertDismissed,
  onDismissBrewAlert,
  premixAlerts,
  onOpenBrewConfirm,
  onOpenBrewModal,
  isSugarAlertDismissed,
  onDismissSugarAlert,
  isGulaLow,
  isGulaCritical,
  availableGulaStockMl,
  gulaJumboCupsLeft,
  isSugarRefilling,
  onPromptSugarRefill,
  onOpenSugarModal,
}: StockAlertBannersProps) {
  return (
    <>
      {/* Toast Peringatan Stok */}
      {stockAlertMessage && (
        <div className="p-3 bg-rose-50 border-2 border-rose-500 rounded-xl flex items-center justify-between gap-3 text-rose-800 text-xs font-bold shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-base">⛔</span>
            <span>{stockAlertMessage}</span>
          </div>
          <button
            onClick={onDismissStockAlert}
            className="text-rose-600 hover:text-rose-900 font-black text-sm px-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Toast Sukses Re-Brewing / Isi Ulang Teh */}
      {brewSuccessToast && (
        <div className="p-3 bg-emerald-50 border-2 border-emerald-500 rounded-xl flex items-center justify-between gap-3 text-emerald-950 text-xs font-bold shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-base">🫖</span>
            <span>{brewSuccessToast}</span>
          </div>
          <button
            type="button"
            onClick={onDismissBrewSuccess}
            className="text-emerald-700 hover:text-emerald-950 font-black text-sm px-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Banner Notifikasi Re-Brewing Teh Dispenser */}
      {/* 1. Mode Chip Ramping (Peringatan Awal: Sisa Teh 1.501 - 3.000 ml) */}
      {!isBrewAlertDismissed &&
        premixAlerts
          .filter((a) => a.isLow)
          .map((a) => (
            <div
              key={a.type}
              className="flex items-center justify-between gap-2 px-3 py-1.5 bg-amber-50 border border-amber-300 rounded-xl text-xs font-bold text-amber-950 shadow-xs"
            >
              <div className="flex items-center gap-2 min-w-0 truncate">
                <span className="text-sm shrink-0">🫖</span>
                <span className="truncate">
                  {a.label} sisa <strong>{(a.availableMl / 1000).toFixed(1)}L</strong> (
                  {Math.round(a.availableMl)} ml / 8L). Mulai panaskan air seduh 8L (~50 mnt).
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenBrewConfirm(a.type)}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer active:scale-95"
                >
                  Selesai Brew (8L)
                </button>
                <button
                  type="button"
                  onClick={onOpenBrewModal}
                  className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Atur
                </button>
                <button
                  type="button"
                  onClick={onDismissBrewAlert}
                  className="p-1 text-amber-700 hover:text-amber-950 cursor-pointer"
                  title="Sembunyikan sementara"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

      {/* 2. Mode Banner Kritis Penuh (Hanya Saat Sisa Teh <= 1.500 ml) */}
      {!isBrewAlertDismissed &&
        premixAlerts
          .filter((a) => a.isCritical)
          .map((a) => (
            <div
              key={a.type}
              className="rounded-2xl p-3.5 sm:p-4 border bg-rose-600 text-white border-rose-500 shadow-sm ring-2 ring-rose-400"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/25 flex items-center justify-center text-2xl shrink-0 border border-white/40">
                    🫖
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white text-rose-800 shadow-xs">
                        🚨 {a.label.toUpperCase()} SANGAT KRITIS
                      </span>
                      <span className="text-xs font-mono font-bold text-white/95">
                        Sisa {(a.availableMl / 1000).toFixed(1)} Liter (
                        {Math.round(a.availableMl)} ml / 8.000 ml)
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-black tracking-tight text-white mt-1">
                      {a.label} Hampir Habis! Segera Isi Ulang
                    </h3>

                    <p className="text-xs text-white/95 mt-1 leading-snug">
                      Sisa teh cukup untuk <strong>~{a.jumboLeft} cup Jumbo</strong> (200 ml) atau{" "}
                      <strong>~{a.regulerLeft} cup Reguler</strong> (180 ml). Estimasi waktu
                      merebus &amp; mendinginkan 8L teh adalah <strong>~50–60 menit</strong>.
                      Masak air sekarang agar tidak kehabisan stok saat antrean!
                    </p>
                  </div>
                </div>

                {/* Tombol Aksi di Banner */}
                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap sm:flex-nowrap pt-1 sm:pt-0">
                  <button
                    type="button"
                    onClick={() => onOpenBrewConfirm(a.type)}
                    className="flex-1 sm:flex-initial px-3.5 py-2 bg-white hover:bg-emerald-50 text-emerald-950 rounded-xl text-xs font-black shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    title="Klik jika batch teh 8L baru sudah selesai diseduh dan dituang ke dispenser"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Selesai Brew (Isi 8L)</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenBrewModal}
                    className="px-2.5 py-2 bg-black/20 hover:bg-black/30 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                    title="Buka panduan & sesuaikan volume teh"
                  >
                    <span>Atur</span>
                  </button>

                  <button
                    type="button"
                    onClick={onDismissBrewAlert}
                    className="p-2 bg-black/10 hover:bg-black/20 text-white/80 hover:text-white rounded-xl transition cursor-pointer"
                    title="Sembunyikan sementara (air sedang direbus)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Visual Mini Progress Bar */}
              <div className="mt-2.5 w-full bg-black/25 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full"
                  style={{
                    width: `${Math.min(100, Math.max(0, (a.availableMl / 8000) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ))}

      {/* Toast Sukses Re-Brewing / Isi Ulang Gula Cair */}
      {sugarSuccessToast && (
        <div className="p-3 bg-amber-50 border-2 border-amber-500 rounded-xl flex items-center justify-between gap-3 text-amber-950 text-xs font-bold shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-base">🍯</span>
            <span>{sugarSuccessToast}</span>
          </div>
          <button
            type="button"
            onClick={onDismissSugarSuccess}
            className="text-amber-700 hover:text-amber-950 font-black text-sm px-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Banner Notifikasi Re-Brewing Gula Cair */}
      {/* 1. Mode Chip Ramping (Peringatan Awal: Sisa Gula 3 - 6 Cup Jumbo / 120 - 240 ml) */}
      {isGulaLow && !isGulaCritical && !isSugarAlertDismissed && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-amber-50 border border-amber-300 rounded-xl text-xs font-bold text-amber-950 shadow-xs">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="text-sm shrink-0">🍯</span>
            <span className="truncate">
              Gula sisa <strong>{Math.round(availableGulaStockMl)} ml</strong> (~
              {gulaJumboCupsLeft} cup jumbo). Masak 1 kg gula pasir sekarang.
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={isSugarRefilling}
              onClick={() => onPromptSugarRefill(1000)}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer active:scale-95 disabled:opacity-50"
            >
              Selesai Masak (+1L)
            </button>
            <button
              type="button"
              onClick={onOpenSugarModal}
              className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Atur
            </button>
            <button
              type="button"
              onClick={onDismissSugarAlert}
              className="p-1 text-amber-700 hover:text-amber-950 cursor-pointer"
              title="Sembunyikan sementara"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Mode Banner Kritis Penuh (Hanya Saat Sisa Gula <= 2 Cup Jumbo / <= 80 ml) */}
      {isGulaCritical && !isSugarAlertDismissed && (
        <div className="rounded-2xl p-3.5 sm:p-4 border bg-rose-600 text-white border-rose-500 shadow-sm ring-2 ring-rose-400">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/25 flex items-center justify-center text-2xl shrink-0 border border-white/40">
                🍯
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white text-rose-800 shadow-xs">
                    🚨 GULA CAIR SANGAT KRITIS
                  </span>
                  <span className="text-xs font-mono font-bold text-white/95">
                    Sisa ~{gulaJumboCupsLeft} Cup Jumbo Normal ({Math.round(availableGulaStockMl)}{" "}
                    ml)
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-black tracking-tight text-white mt-1">
                  Gula Cair Hampir Habis! Segera Masak Simple Syrup Sekarang
                </h3>

                <p className="text-xs text-white/95 mt-1 leading-snug">
                  Sisa cairan gula tinggal <strong>{Math.round(availableGulaStockMl)} ml</strong>{" "}
                  (cukup untuk <strong>~{gulaJumboCupsLeft} cup Jumbo</strong> @50ml atau{" "}
                  <strong>~{Math.floor(availableGulaStockMl / 40)} cup Reguler</strong> @40ml).
                  Standar SOP Poci: <strong>1 kg Gula Pasir</strong> menghasilkan{" "}
                  <strong>1 Liter (1.000 ml) Gula Cair</strong>.
                </p>
              </div>
            </div>

            {/* Tombol Aksi di Banner */}
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap sm:flex-nowrap pt-1 sm:pt-0">
              <button
                type="button"
                disabled={isSugarRefilling}
                onClick={() => onPromptSugarRefill(1000)}
                className="flex-1 sm:flex-initial px-3.5 py-2 bg-white hover:bg-amber-50 text-amber-950 rounded-xl text-xs font-black shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
                title="Klik jika batch gula baru sudah matang dan siap disajikan (+1.000 ml)"
              >
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                <span>{isSugarRefilling ? "Menyimpan..." : "Selesai Masak (+1L)"}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSugarModal}
                className="px-2.5 py-2 bg-black/20 hover:bg-black/30 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                title="Atur takaran atau panduan memasak gula"
              >
                <span>Atur</span>
              </button>

              <button
                type="button"
                onClick={onDismissSugarAlert}
                className="p-2 bg-black/10 hover:bg-black/20 text-white/80 hover:text-white rounded-xl transition cursor-pointer"
                title="Sembunyikan sementara (gula sedang dimasak)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Visual Mini Progress Bar */}
          <div className="mt-2.5 w-full bg-black/25 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-white rounded-full"
              style={{
                width: `${Math.min(100, Math.max(0, (availableGulaStockMl / 2000) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}
    </>
  );
});
