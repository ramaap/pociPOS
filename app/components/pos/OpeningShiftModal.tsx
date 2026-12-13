"use client";

import React from "react";
import { Coins, Layers, RefreshCw, Sunrise } from "lucide-react";
import { Outlet, RawMaterialStock } from "./types";

interface OpeningShiftModalProps {
  outlet: Outlet;
  isClosedTodayOutlet: boolean;
  needClosedDayPin: boolean;
  closedDayPin: string;
  onChangeClosedDayPin: (val: string) => void;
  openingCashFloat: number;
  onChangeOpeningCashFloat: (val: number) => void;
  rawMaterials: RawMaterialStock[];
  openingStockValues: Record<string, number>;
  onChangeOpeningStockValues: (vals: Record<string, number>) => void;
  openingBroughtJasmineMl: number;
  onChangeOpeningBroughtJasmineMl: (val: number) => void;
  openingBroughtVanillaMl: number;
  onChangeOpeningBroughtVanillaMl: (val: number) => void;
  openingDeductMasterJasmineSachet: number;
  onChangeOpeningDeductMasterJasmineSachet: (val: number) => void;
  openingDeductMasterVanillaSachet: number;
  onChangeOpeningDeductMasterVanillaSachet: (val: number) => void;
  openingMessage: string | null;
  openingLoading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export default function OpeningShiftModal({
  outlet,
  isClosedTodayOutlet,
  needClosedDayPin,
  closedDayPin,
  onChangeClosedDayPin,
  openingCashFloat,
  onChangeOpeningCashFloat,
  rawMaterials,
  openingStockValues,
  onChangeOpeningStockValues,
  openingBroughtJasmineMl,
  onChangeOpeningBroughtJasmineMl,
  openingBroughtVanillaMl,
  onChangeOpeningBroughtVanillaMl,
  openingDeductMasterJasmineSachet,
  onChangeOpeningDeductMasterJasmineSachet,
  openingDeductMasterVanillaSachet,
  onChangeOpeningDeductMasterVanillaSachet,
  openingMessage,
  openingLoading,
  onSubmit,
  onClose,
}: OpeningShiftModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-md border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xl shadow-xs">
              🌅
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                Opening Kedai (Buka Shift)
              </h3>
              <p className="text-xs text-emerald-700 font-bold">{outlet.name}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup modal opening shift"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-lg hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="space-y-4 my-4 overflow-y-auto flex-1 pr-1">
            {(isClosedTodayOutlet || needClosedDayPin) && (
              <div className="p-3 bg-amber-100 rounded-2xl border border-amber-300 text-xs text-amber-900 space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <span>🚪</span> Hari ini kedai tutup (jadwal libur mingguan)
                </p>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Untuk tetap membuka shift hari ini, masukkan PIN Owner.
                </p>
                <input
                  id="opening-closed-day-pin"
                  name="closedDayPin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  value={closedDayPin}
                  onChange={(e) => onChangeClosedDayPin(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="PIN Owner"
                />
              </div>
            )}
            {/* Panduan Ringkas */}
            <div className="p-3 bg-amber-50/80 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <span>✨</span> Buka Shift &amp; Segarkan Persediaan:
              </p>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Periksa uang kas kecil yang Anda bawa dan sesuaikan angka stok fisik kedai saat
                buka gerai (termasuk jika ada restock pagi).
              </p>
            </div>

            {/* BAGIAN 1: Uang Cash yang Dibawa Kasir */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="opening-cash-float"
                  className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
                >
                  <Coins className="w-4 h-4 text-amber-600" />
                  1. Uang Cash yang Dibawa (Modal Kas Awal)
                </label>
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-extrabold text-slate-400">
                  Rp
                </span>
                <input
                  id="opening-cash-float"
                  name="openingCashFloat"
                  type="number"
                  min="0"
                  step="1000"
                  required
                  value={openingCashFloat}
                  onChange={(e) => onChangeOpeningCashFloat(Number(e.target.value) || 0)}
                  className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-base font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="Contoh: 100000"
                />
              </div>

              {/* Quick Nominal Buttons */}
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Pilihan Cepat:
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[0, 50000, 100000, 150000, 200000, 300000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => onChangeOpeningCashFloat(amt)}
                      className={`py-1.5 px-1 rounded-lg text-[10px] font-bold border transition ${
                        openingCashFloat === amt
                          ? "bg-amber-500 border-amber-600 text-white shadow-xs"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {amt === 0 ? "Rp 0" : `Rp ${(amt / 1000).toLocaleString("id-ID")}k`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* BAGIAN 2: Ketersediaan Stok Bahan Baku Fisik Kedai */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  2. Verifikasi &amp; Refresh Ketersediaan Stok
                </label>
                <span className="text-[10px] text-slate-400 font-semibold">
                  Bisa diedit bila ada restock
                </span>
              </div>

              <div className="space-y-2">
                {rawMaterials
                  .filter((rm) => {
                    const lower = rm.name.toLowerCase();
                    return !lower.includes("kantong teh") && !lower.includes("krampul selasih");
                  })
                  .map((rm) => {
                    const currentVal =
                      openingStockValues[rm.id] !== undefined
                        ? openingStockValues[rm.id]
                        : rm.current_stock || 0;

                    const isCup =
                      rm.unit.toLowerCase() === "pcs" && rm.name.toLowerCase().includes("cup");
                    const isLiquid = rm.unit.toLowerCase() === "ml";
                    const isSachet =
                      rm.unit.toLowerCase() === "sachet" ||
                      rm.name.toLowerCase().includes("sachet") ||
                      rm.name.toLowerCase().includes("mix");

                    return (
                      <div
                        key={rm.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200 gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 truncate">{rm.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {isCup
                              ? "Gelas saji"
                              : isLiquid
                              ? "Sirup / Gula cair"
                              : isSachet
                              ? "Sachet bubuk rasa"
                              : "Bahan baku"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={currentVal}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              onChangeOpeningStockValues({
                                ...openingStockValues,
                                [rm.id]: val,
                              });
                            }}
                            className="w-20 px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-right text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                          <span className="text-[10px] font-bold text-slate-500 w-10 text-left">
                            {rm.unit}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* BAGIAN 3: Tambahan Biang Teh yang Dibawa (Jasmine & Vanilla) */}
            <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                  <span>🫖</span>
                  <span>3. Tambahan Biang Teh yang Dibawa</span>
                </label>
                <span className="text-xs text-emerald-700 font-semibold">Opsional (ml)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white p-3 rounded-xl border border-emerald-200 space-y-1.5">
                  <label
                    htmlFor="opening-jasmine-ml"
                    className="text-xs font-bold text-slate-800 block"
                  >
                    Biang Teh Jasmine (ml)
                  </label>
                  <input
                    id="opening-jasmine-ml"
                    name="openingBroughtJasmineMl"
                    type="number"
                    min="0"
                    step="100"
                    value={openingBroughtJasmineMl}
                    onChange={(e) =>
                      onChangeOpeningBroughtJasmineMl(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="0"
                  />
                  <div className="flex gap-1 flex-wrap">
                    {[0, 1000, 2000, 4000, 8000].map((ml) => (
                      <button
                        key={`jas-${ml}`}
                        type="button"
                        onClick={() => onChangeOpeningBroughtJasmineMl(ml)}
                        className={`px-2 py-1 rounded text-xs font-bold border transition cursor-pointer ${
                          openingBroughtJasmineMl === ml
                            ? "bg-emerald-600 border-emerald-700 text-white"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-emerald-50"
                        }`}
                      >
                        {ml === 0 ? "0" : `+${ml / 1000}L`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-3 rounded-xl border border-amber-200 space-y-1.5">
                  <label
                    htmlFor="opening-vanilla-ml"
                    className="text-xs font-bold text-slate-800 block"
                  >
                    Biang Teh Vanilla (ml)
                  </label>
                  <input
                    id="opening-vanilla-ml"
                    name="openingBroughtVanillaMl"
                    type="number"
                    min="0"
                    step="100"
                    value={openingBroughtVanillaMl}
                    onChange={(e) =>
                      onChangeOpeningBroughtVanillaMl(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="0"
                  />
                  <div className="flex gap-1 flex-wrap">
                    {[0, 1000, 2000, 4000, 8000].map((ml) => (
                      <button
                        key={`van-${ml}`}
                        type="button"
                        onClick={() => onChangeOpeningBroughtVanillaMl(ml)}
                        className={`px-2 py-1 rounded text-xs font-bold border transition cursor-pointer ${
                          openingBroughtVanillaMl === ml
                            ? "bg-amber-500 border-amber-600 text-white"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-amber-50"
                        }`}
                      >
                        {ml === 0 ? "0" : `+${ml / 1000}L`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Potong Stok Teh Jumbo Sachet dari Pusat (Awal Hari) */}
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2.5">
              <div>
                <span className="text-xs font-extrabold text-indigo-950 block">
                  📦 Potong Teh Jumbo Sachet dari Pusat (Awal Hari)
                </span>
                <span className="text-[11px] text-indigo-800 block">
                  Mengurangi stok Pusat saat membuat biang teh awal hari (1 sachet = 2.000 ml).
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-white border border-indigo-200 rounded-lg p-2.5 space-y-1.5">
                  <label
                    htmlFor="opening-master-jasmine-sachet"
                    className="text-xs font-bold text-slate-700 block"
                  >
                    Teh Jasmine Jumbo Pusat (Sachet)
                  </label>
                  <input
                    id="opening-master-jasmine-sachet"
                    name="openingDeductMasterJasmineSachet"
                    type="number"
                    min="0"
                    step="1"
                    value={openingDeductMasterJasmineSachet}
                    onChange={(e) =>
                      onChangeOpeningDeductMasterJasmineSachet(
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="0"
                  />
                </div>
                <div className="bg-white border border-indigo-200 rounded-lg p-2.5 space-y-1.5">
                  <label
                    htmlFor="opening-master-vanilla-sachet"
                    className="text-xs font-bold text-slate-700 block"
                  >
                    Teh Vanilla Jumbo Pusat (Sachet)
                  </label>
                  <input
                    id="opening-master-vanilla-sachet"
                    name="openingDeductMasterVanillaSachet"
                    type="number"
                    min="0"
                    step="1"
                    value={openingDeductMasterVanillaSachet}
                    onChange={(e) =>
                      onChangeOpeningDeductMasterVanillaSachet(
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            {openingMessage && (
              <p className="text-xs font-bold text-center text-rose-600">{openingMessage}</p>
            )}
          </div>

          <div className="flex gap-2 pt-3 border-t border-slate-100 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={openingLoading}
              className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {openingLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sunrise className="w-4 h-4" />
              )}
              <span>{openingLoading ? "Membuka Shift..." : "Buka Kedai & Mulai Shift"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
