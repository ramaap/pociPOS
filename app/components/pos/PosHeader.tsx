"use client";

import React from "react";
import Link from "next/link";
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Store,
  Lock,
  Sliders,
  ChevronDown,
  ChevronUp,
  X,
  Sunrise,
  ClipboardList,
  Receipt,
  AlertTriangle,
  Layers,
  ShoppingBag,
  Banknote,
  Dices,
} from "lucide-react";
import { Outlet } from "./types";

interface PosHeaderProps {
  currentOutletObj?: Outlet;
  isOnline: boolean;
  pendingSyncCount: number;
  isSyncing: boolean;
  syncErrorMessage: string | null;
  onSync: () => void;
  isMobileOperasionalOpen: boolean;
  onToggleMobileOperasional: () => void;
  onCloseMobileOperasional: () => void;
  onOpenOutletPinModal: () => void;
  onOpenOpeningModal: () => void;
  onOpenExpenseModal: () => void;
  showSimulationButton: boolean;
  isSimulationMode: boolean;
  onToggleSimulationMode: () => void;
  isLiteMode: boolean;
  onToggleLiteMode: () => void;
}

export const PosHeader = React.memo(function PosHeader({
  currentOutletObj,
  isOnline,
  pendingSyncCount,
  isSyncing,
  syncErrorMessage,
  onSync,
  isMobileOperasionalOpen,
  onToggleMobileOperasional,
  onCloseMobileOperasional,
  onOpenOutletPinModal,
  onOpenOpeningModal,
  onOpenExpenseModal,
  showSimulationButton,
  isSimulationMode,
  onToggleSimulationMode,
  isLiteMode,
  onToggleLiteMode,
}: PosHeaderProps) {
  return (
    <>
      <header className="bg-emerald-900 text-white relative lg:sticky lg:top-0 z-30 shadow-sm w-full">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 py-2.5 sm:py-3 space-y-2 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-4">
          {/* ================= BARIS BRAND HEADER & STATUS ================= */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            {/* Logo & Brand Name */}
            <div className="flex items-center space-x-2 sm:space-x-2.5 min-w-0">
              <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm shrink-0 border border-amber-300 overflow-hidden">
                <img src="/logo.jpg" alt="Logo Teh Cap Poci" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <h1 className="font-black text-sm sm:text-base md:text-lg lg:text-xl tracking-tight text-white whitespace-nowrap">
                    TEH CAP POCI
                  </h1>
                  <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-400 text-slate-950 uppercase shrink-0">
                    Multi-Kedai
                  </span>
                </div>
                <p className="text-[10px] text-emerald-200 font-mono truncate hidden md:block">
                  Central Kitchen Strict BOM POS Terminal
                </p>
              </div>
            </div>

            {/* Status Online/Offline & Sync di Mobile (Kanan Atas) */}
            <div className="flex lg:hidden items-center space-x-1.5 shrink-0">
              <div
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-semibold shadow-2xs shrink-0 transition ${
                  isOnline
                    ? "bg-emerald-950/80 text-emerald-200 border border-emerald-600/50"
                    : "bg-rose-950/90 text-rose-200 border border-rose-500"
                }`}
              >
                {isOnline ? (
                  <>
                    <Wifi className="w-3 h-3 text-emerald-400" />
                    <span>Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-rose-400" />
                    <span>Offline</span>
                  </>
                )}
              </div>

              {pendingSyncCount > 0 && (
                <button
                  type="button"
                  onClick={onSync}
                  disabled={isSyncing}
                  className="flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 transition shadow shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncing ? "animate-spin" : ""}`} />
                  <span>Sync ({pendingSyncCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* ================= 2 PILIHAN UTAMA KHUSUS MOBILE (KEDAI & OPERASIONAL) ================= */}
          <div className="grid grid-cols-2 gap-2 w-full pt-1 lg:hidden">
            {/* 1. Pilihan Kedai Mana (Besar, Jelas, & Akses PIN Cepat) */}
            <button
              type="button"
              onClick={onOpenOutletPinModal}
              className="h-14 px-3 rounded-xl bg-emerald-950/90 border border-emerald-500/70 hover:border-amber-400 flex items-center justify-between text-left shadow-sm active:scale-[0.98] transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-8 h-8 rounded-lg bg-emerald-800 flex items-center justify-center shrink-0 border border-emerald-600/50">
                  <Store className="w-4 h-4 text-amber-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1">
                    <span>Kedai</span>
                    <Lock className="w-2.5 h-2.5 text-amber-400" />
                  </div>
                  <div
                    className="font-extrabold text-xs text-white truncate"
                    title={currentOutletObj?.name || "Kedai Cap Poci"}
                  >
                    {currentOutletObj?.name || "Pilih Kedai"}
                  </div>
                </div>
              </div>
            </button>

            {/* 2. Pilihan Operasional dengan Dropdown */}
            <button
              type="button"
              onClick={onToggleMobileOperasional}
              className="h-14 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black flex items-center justify-between shadow-sm border border-amber-300 active:scale-[0.98] transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-slate-950 text-amber-400 flex items-center justify-center shrink-0">
                  <Sliders className="w-4 h-4" />
                </div>
                <div className="min-w-0 text-left">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-950/80">
                    Menu
                  </div>
                  <div className="font-black text-xs leading-tight">Operasional</div>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-950 shrink-0 transition-transform duration-200 ${
                  isMobileOperasionalOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {/* ================= DROPDOWN MENU OPERASIONAL (KHUSUS MOBILE) ================= */}
          {isMobileOperasionalOpen && (
            <>
              {/* Backdrop klik di luar untuk menutup */}
              <div
                className="fixed inset-0 bg-black/75 z-40 transition-opacity lg:hidden"
                onClick={onCloseMobileOperasional}
              />
              <div className="absolute top-full left-0 right-0 mx-2.5 mt-2 bg-white rounded-2xl shadow-sm border-2 border-emerald-600 z-50 p-3.5 space-y-2 text-slate-800 lg:hidden">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-700" />
                    <span className="font-black text-xs sm:text-sm text-slate-900 uppercase tracking-wide">
                      Menu Operasional Kedai
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseMobileOperasional}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 pt-1">
                  {/* a. Buka Tutup Shift */}
                  {currentOutletObj?.shift_status === "closed" ? (
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMobileOperasional();
                        onOpenOpeningModal();
                      }}
                      className="w-full flex items-center justify-between p-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black shadow-sm border border-amber-300 text-left cursor-pointer transition active:scale-[0.98]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-950 text-amber-400 flex items-center justify-center shrink-0">
                          <Sunrise className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold">
                            a. Buka Shift (Opening Kedai)
                          </div>
                          <div className="text-[11px] font-semibold text-amber-950/80">
                            Shift Masih Tutup • Mulai Penjualan
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] bg-slate-950 text-amber-300 font-bold px-2.5 py-1 rounded-lg">
                        Buka →
                      </span>
                    </button>
                  ) : (
                    <Link
                      href="/closing"
                      onClick={onCloseMobileOperasional}
                      className="w-full flex items-center justify-between p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-950 font-black border border-emerald-200 text-left transition active:scale-[0.98]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                          <ClipboardList className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold">
                            a. Tutup Shift (Closing)
                          </div>
                          <div className="text-[11px] font-medium text-emerald-700">
                            Shift Aktif • Hitung Blind Count Akhir Hari
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-lg">
                        Tutup →
                      </span>
                    </Link>
                  )}

                  {/* b. Pengeluaran Beban */}
                  <button
                    type="button"
                    disabled={currentOutletObj?.shift_status === "closed"}
                    onClick={() => {
                      onCloseMobileOperasional();
                      onOpenExpenseModal();
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition active:scale-[0.98] ${
                      currentOutletObj?.shift_status === "closed"
                        ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                        : "bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-200 cursor-pointer shadow-2xs"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                          currentOutletObj?.shift_status === "closed"
                            ? "bg-slate-200 text-slate-400"
                            : "bg-amber-500 text-slate-950"
                        }`}
                      >
                        <Receipt className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                          b. Pengeluaran Beban Harian
                        </div>
                        <div className="text-[11px] font-medium text-slate-500">
                          {currentOutletObj?.shift_status === "closed"
                            ? "Buka shift dahulu untuk catat pengeluaran"
                            : "Catat beli es batu, gas LPG, kresek, dll"}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-extrabold ${
                        currentOutletObj?.shift_status === "closed"
                          ? "text-slate-400"
                          : "text-amber-800"
                      }`}
                    >
                      Catat +
                    </span>
                  </button>

                  {/* c. Mode Ringan */}
                  <button
                    type="button"
                    onClick={onToggleLiteMode}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">
                        Mode Ringan Tablet
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Matikan animasi &amp; auto-pantun
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                        isLiteMode
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {isLiteMode ? "AKTIF" : "NONAKTIF"}
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ================= SISI KANAN NAVBAR DESKTOP (lg+) ================= */}
          <div className="hidden lg:flex items-center justify-end gap-2 flex-nowrap min-w-0">
            {/* Tombol Buka Shift */}
            <button
              type="button"
              disabled={currentOutletObj?.shift_status !== "closed"}
              onClick={onOpenOpeningModal}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm ${
                currentOutletObj?.shift_status === "closed"
                  ? "bg-amber-400 hover:bg-amber-300 text-slate-950 ring-2 ring-amber-300 font-extrabold cursor-pointer"
                  : "opacity-60 cursor-not-allowed bg-slate-800/70 text-slate-200 border border-slate-700 shadow-none"
              }`}
              title={
                currentOutletObj?.shift_status === "closed"
                  ? "Shift tutup. Klik untuk Buka Shift / Opening Kedai (Refresh Stok & Uang Cash Dibawa)"
                  : "Shift sudah dibuka (Sedang Aktif)"
              }
            >
              <Sunrise className="w-3.5 h-3.5" />
              <span>Buka Shift</span>
            </button>

            {/* Tombol Mode Simulasi (Hanya tampil jika URL ?simulasi=1) */}
            {showSimulationButton && (
              <button
                type="button"
                onClick={onToggleSimulationMode}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer ${
                  isSimulationMode
                    ? "bg-purple-500 hover:bg-purple-400 text-white ring-2 ring-purple-300"
                    : "bg-slate-800 hover:bg-slate-700 text-purple-200 border border-purple-500/40"
                }`}
                title="Aktifkan Mode Simulasi untuk tes keranjang & promo tanpa buka shift atau simpan ke database"
              >
                <span>{isSimulationMode ? "Simulasi: ON" : "Simulasi"}</span>
              </button>
            )}

            {/* Tombol Pengeluaran Beban */}
            <button
              type="button"
              disabled={currentOutletObj?.shift_status === "closed"}
              onClick={onOpenExpenseModal}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm ${
                currentOutletObj?.shift_status === "closed"
                  ? "opacity-60 cursor-not-allowed bg-slate-800/70 text-slate-200 border border-slate-700 shadow-none"
                  : "bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
              }`}
              title={
                currentOutletObj?.shift_status === "closed"
                  ? "Buka shift terlebih dahulu untuk mencatat pengeluaran"
                  : "Catat Pengeluaran Kedai (Es Batu, Gas LPG, Sedotan, dll)"
              }
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>+ Pengeluaran (Beban)</span>
            </button>

            {/* Tombol Tutup Shift */}
            {currentOutletObj?.shift_status === "closed" ? (
              <button
                type="button"
                disabled
                className="opacity-60 cursor-not-allowed bg-slate-800/70 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1 shadow-none"
                title="Shift belum dibuka. Buka shift terlebih dahulu sebelum dapat menutup shift."
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Tutup Shift</span>
              </button>
            ) : (
              <Link
                href="/closing"
                className="flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white transition shadow-sm"
                title="Tutup Shift (Blind Count)"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Tutup Shift</span>
              </Link>
            )}

            {/* Badge Outlet Terkunci Per Perangkat */}
            <div className="flex items-center justify-between bg-emerald-950/80 border border-emerald-600/50 rounded-xl px-3 py-1.5 text-xs min-w-0 gap-2 shadow-2xs">
              <div className="flex items-center min-w-0 gap-1.5 truncate">
                <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span
                  className="font-extrabold text-white text-xs truncate max-w-[140px]"
                  title={currentOutletObj?.name || "Kedai Teh Poci"}
                >
                  {currentOutletObj?.name || "Kedai Cap Poci"}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenOutletPinModal}
                className="shrink-0 px-2 py-0.5 hover:bg-emerald-800 text-emerald-300 hover:text-white rounded-md transition flex items-center gap-1 text-[11px] font-bold border border-emerald-700/60 cursor-pointer"
                title="Outlet dikunci di perangkat ini. Klik untuk ganti kedai (Butuh PIN Admin)"
              >
                <Lock className="w-2.5 h-2.5 text-amber-400" />
                <span>Ubah</span>
              </button>
            </div>

            {/* Status Online/Offline */}
            <div
              className={`flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-2xs shrink-0 transition ${
                isOnline
                  ? "bg-emerald-950/70 text-emerald-200 border border-emerald-600/50"
                  : "bg-rose-950/90 text-rose-200 border border-rose-500"
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-rose-400" />
                  <span>Offline</span>
                </>
              )}
            </div>

            {/* Toggle Mode Ringan */}
            <button
              type="button"
              onClick={onToggleLiteMode}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border shrink-0 cursor-pointer ${
                isLiteMode
                  ? "bg-emerald-950/80 text-emerald-200 border-emerald-500/60"
                  : "bg-slate-800 text-slate-300 border-slate-600"
              }`}
              title="Mode Ringan: matikan animasi & auto-fetch pantun untuk tablet 2 GB RAM"
            >
              {isLiteMode ? "Ringan: ON" : "Ringan: OFF"}
            </button>

            {/* Sync Button */}
            {pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={onSync}
                disabled={isSyncing}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 transition shadow shrink-0 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? "animate-spin" : ""}`} />
                <span>Sync ({pendingSyncCount})</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Offline Pending Sync Warning Banner */}
      {pendingSyncCount > 0 && (
        <div className="bg-amber-400 text-slate-950 px-3 sm:px-6 py-2.5 border-b-2 border-amber-500 shadow-sm flex flex-wrap items-center justify-between gap-2.5 z-20 sticky top-0 lg:top-[68px]">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold min-w-0">
            <AlertTriangle className="w-5 h-5 text-slate-950 shrink-0" />
            <span className="truncate">
              Ada <strong>{pendingSyncCount} transaksi</strong> tersimpan di memori offline tablet
              (belum tersinkron ke server).
            </span>
            {syncErrorMessage && (
              <span className="text-[11px] font-medium text-rose-950 bg-amber-300 px-2 py-0.5 rounded border border-amber-600 break-words">
                Info: {syncErrorMessage}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onSync}
            disabled={isSyncing}
            className="px-3.5 py-1.5 bg-slate-950 hover:bg-slate-900 active:scale-95 text-amber-300 text-xs font-black rounded-xl shadow flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            <span>{isSyncing ? "Menyinkronkan..." : "Sync Sekarang"}</span>
          </button>
        </div>
      )}
    </>
  );
});

interface PosStatusStripProps {
  outletName?: string;
  isShiftClosed: boolean;
  isServerShiftClosed: boolean;
  onOpenOpeningModal: () => void;
  onOpenBrewModal: () => void;
  onOpenSugarModal: () => void;
  onOpenLocalHistory: () => void;
  onOpenExpenseModal: () => void;
  premixJasmineMl: number;
  premixVanillaMl: number;
  totalPremixMl: number;
  availableGulaStockMl: number;
  isGulaLow: boolean;
  isGulaCritical: boolean;
  todayCupsSold: number;
  dailyTargetCups: number;
  initialCash: number;
  todayCashIn: number;
  todayExpenseTotal: number;
  currentCashBalance: number;
  pantunText: string;
  isPantunLoading: boolean;
  isPantunCollapsed: boolean;
  onRefreshPantun: () => void;
  onTogglePantunCollapsed: () => void;
}

export const PosStatusStrip = React.memo(function PosStatusStrip({
  outletName,
  isShiftClosed,
  isServerShiftClosed,
  onOpenOpeningModal,
  onOpenBrewModal,
  onOpenSugarModal,
  onOpenLocalHistory,
  onOpenExpenseModal,
  premixJasmineMl,
  premixVanillaMl,
  totalPremixMl,
  availableGulaStockMl,
  isGulaLow,
  isGulaCritical,
  todayCupsSold,
  dailyTargetCups,
  initialCash,
  todayCashIn,
  todayExpenseTotal,
  currentCashBalance,
  pantunText,
  isPantunLoading,
  isPantunCollapsed,
  onRefreshPantun,
  onTogglePantunCollapsed,
}: PosStatusStripProps) {
  const isTargetReached = todayCupsSold >= dailyTargetCups;
  const progressPercent = Math.min(100, Math.round((todayCupsSold / (dailyTargetCups || 1)) * 100));

  return (
    <>
      {/* Banner Peringatan jika Shift Kedai Masih Tutup */}
      {isServerShiftClosed && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xl shrink-0 shadow-xs">
              🌅
            </div>
            <div>
              <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 flex items-center gap-1.5">
                <span>Shift Kedai Ini Belum Dibuka (Tutup Shift Selesai)</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black uppercase">
                  Tutup
                </span>
              </h4>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                Silakan lakukan <strong>Opening Kedai</strong> untuk mengecek stok awal &amp;
                memasukkan modal uang cash yang dibawa kasir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenOpeningModal}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-sm transition shrink-0 flex items-center justify-center gap-1.5"
          >
            <Sunrise className="w-4 h-4" />
            <span>Buka Kedai / Opening Shift</span>
          </button>
        </div>
      )}

      {/* Quick Booth Live Stock Bar & Penjualan Hari Ini */}
      <div className="bg-white rounded-2xl p-2.5 sm:p-3 shadow-xs border border-slate-200 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 min-w-0">
            <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">Stok &amp; Kas ({outletName}):</span>
          </div>
        </div>

        {/* Hanya Tampilkan 5 Indikator: Dispenser Teh, Cairan Gula, Terjual, Kas di Laci, Kas Keluar */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono">
          {/* 1. Sisa Larutan Premix (Jasmine & Vanilla) */}
          <button
            type="button"
            onClick={onOpenBrewModal}
            title={`Larutan Premix Jasmine: ${(premixJasmineMl / 1000).toFixed(
              1
            )}L · Vanilla: ${(premixVanillaMl / 1000).toFixed(1)}L - Klik untuk kelola seduhan`}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold border flex items-center justify-between sm:justify-start gap-1.5 transition cursor-pointer shadow-2xs ${
              totalPremixMl <= 1500
                ? "bg-rose-100 text-rose-800 border-rose-300 font-black"
                : totalPremixMl <= 3000
                ? "bg-amber-100 text-amber-900 border-amber-300 font-bold"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
            }`}
          >
            <span className="flex items-center gap-1">
              <span className="text-xs">🫖</span>
              <span className="text-slate-500">Larutan Premix:</span>
            </span>
            <strong
              className={
                totalPremixMl <= 1500
                  ? "text-rose-700"
                  : totalPremixMl <= 3000
                  ? "text-amber-800"
                  : "text-emerald-700"
              }
            >
              J:{(premixJasmineMl / 1000).toFixed(1)}L · V:{(premixVanillaMl / 1000).toFixed(1)}L
            </strong>
            {totalPremixMl <= 3000 && (
              <span
                className={`text-[9px] px-1 py-0.2 rounded font-black uppercase text-white ${
                  totalPremixMl <= 1500 ? "bg-rose-600" : "bg-amber-600"
                }`}
              >
                Re-Brew!
              </span>
            )}
          </button>

          {/* 2. Sisa Cairan Gula (Simple Syrup) */}
          <button
            type="button"
            onClick={onOpenSugarModal}
            title={`Sisa Gula Cair: ${(availableGulaStockMl / 1000).toFixed(2)}L (${Math.round(
              availableGulaStockMl
            )} ml) - Klik untuk kelola seduhan gula`}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold border flex items-center justify-between sm:justify-start gap-1.5 transition cursor-pointer shadow-2xs ${
              isGulaCritical
                ? "bg-rose-100 text-rose-800 border-rose-300 font-black"
                : isGulaLow
                ? "bg-amber-100 text-amber-900 border-amber-300 font-bold"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
            }`}
          >
            <span className="flex items-center gap-1">
              <span className="text-xs">🍯</span>
              <span className="text-slate-500">Gula:</span>
            </span>
            <strong
              className={
                isGulaCritical
                  ? "text-rose-700 font-black"
                  : isGulaLow
                  ? "text-amber-800 font-bold"
                  : "text-emerald-700"
              }
            >
              {Math.round(availableGulaStockMl)} ml
            </strong>
            {isGulaCritical ? (
              <span className="text-[9px] px-1 py-0.2 rounded font-black uppercase text-white bg-rose-600">
                Kritis!
              </span>
            ) : isGulaLow ? (
              <span className="text-[9px] px-1 py-0.2 rounded font-black uppercase text-white bg-amber-600">
                Masak!
              </span>
            ) : null}
          </button>

          {/* 3. Terjual Berapa Per Hari + Riwayat Lokal Tablet */}
          <button
            type="button"
            onClick={onOpenLocalHistory}
            title="Klik untuk melihat riwayat transaksi lokal hari ini di tablet"
            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-emerald-900 font-bold border border-emerald-300 flex items-center justify-between sm:justify-start gap-1.5 shadow-2xs cursor-pointer transition"
          >
            <span className="flex items-center gap-1 text-emerald-700">
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>Terjual:</span>
            </span>
            <strong>{todayCupsSold} cup</strong>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-200/80 text-emerald-900 font-extrabold">
              Riwayat
            </span>
          </button>

          {/* 4. Uang di Laci Kasir */}
          <div
            title={
              isShiftClosed
                ? "Shift Sedang Tutup: Kas fisik di laci saat ini Rp 0 (sudah disetor saat penutupan shift)"
                : `Total Uang Cash Fisik di Laci Booth: Modal Awal Dibawa (Rp ${initialCash.toLocaleString(
                    "id-ID"
                  )}) + Penjualan Tunai Masuk (Rp ${todayCashIn.toLocaleString(
                    "id-ID"
                  )}) - Kas Keluar (Rp ${todayExpenseTotal.toLocaleString(
                    "id-ID"
                  )}) = Rp ${currentCashBalance.toLocaleString("id-ID")}`
            }
            className={`px-2.5 py-1.5 rounded-lg font-bold border flex items-center justify-between sm:justify-start gap-1.5 shadow-2xs ${
              isShiftClosed
                ? "bg-slate-100 text-slate-600 border-slate-300"
                : "bg-teal-50 text-teal-950 border-teal-300"
            }`}
          >
            <span
              className={`flex items-center gap-1 ${
                isShiftClosed ? "text-slate-500" : "text-teal-700"
              }`}
            >
              <Banknote className="w-3.5 h-3.5 shrink-0" />
              <span>Kas di Laci:</span>
            </span>
            <div className="flex items-baseline gap-1">
              <strong
                className={
                  isShiftClosed
                    ? "text-slate-700"
                    : currentCashBalance < 0
                    ? "text-rose-600"
                    : "text-teal-950"
                }
              >
                Rp {currentCashBalance.toLocaleString("id-ID")}
              </strong>
              {isShiftClosed && (
                <span className="text-[10px] text-slate-500 font-semibold bg-slate-200 px-1 py-0.2 rounded">
                  Shift Tutup
                </span>
              )}
            </div>
          </div>

          {/* 5. Kas Keluar */}
          <button
            type="button"
            onClick={onOpenExpenseModal}
            className="col-span-2 sm:col-span-1 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-lg text-xs sm:text-sm font-bold border border-amber-300 flex items-center justify-between sm:justify-start gap-2 transition cursor-pointer shadow-2xs"
            title="Catat pengeluaran tunai booth (Es, Gas, Galon, dll)"
          >
            <span className="flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Kas Keluar: <strong>Rp {todayExpenseTotal.toLocaleString("id-ID")}</strong>
              </span>
            </span>
            <span className="text-xs text-amber-800 underline font-extrabold sm:hidden">+ Beban</span>
          </button>
        </div>
      </div>

      {/* Pantun Semangat Karyawan & Progress (Compact & Collapsible) */}
      <div
        className={`rounded-xl px-3 py-1.5 sm:px-3.5 sm:py-2 border ${
          isTargetReached
            ? "bg-emerald-600 text-white border-emerald-500 shadow-xs"
            : "bg-amber-50 border-amber-200 text-slate-800 shadow-2xs"
        }`}
      >
        {/* Header 1 Baris Ramping: Progress + Teks Pantun Singkat + Aksi */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className={`text-[11px] sm:text-xs font-black shrink-0 ${
                isTargetReached ? "text-emerald-100" : "text-amber-950"
              }`}
            >
              {isTargetReached
                ? `🎉 ${todayCupsSold}/${dailyTargetCups} Cup!`
                : `Target: ${todayCupsSold}/${dailyTargetCups} (${progressPercent}%)`}
            </span>

            {/* Progress Bar Mini Inline */}
            <div className="w-16 sm:w-24 bg-black/10 rounded-full h-1.5 overflow-hidden shrink-0 hidden xs:block">
              <div
                className={`h-full rounded-full ${isTargetReached ? "bg-white" : "bg-amber-500"}`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Cuplikan Pantun 1 Baris (Truncated jika collapsed) */}
            <p
              className={`text-[11px] italic font-semibold truncate flex-1 min-w-0 ${
                isTargetReached ? "text-white/95" : "text-amber-900"
              }`}
              title={pantunText}
            >
              “{(pantunText || "Semangat jualan es teh hari ini!").replace(/\n/g, " ")}”
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={isPantunLoading}
              onClick={onRefreshPantun}
              title="Acak pantun berima baru dari Gemini AI"
              className="p-1 sm:px-2 sm:py-0.5 rounded-lg text-[10px] sm:text-[11px] font-bold bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs flex items-center gap-1 transition cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <Dices className={`w-3 h-3 text-amber-700 ${isPantunLoading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{isPantunLoading ? "Menulis..." : "Acak"}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePantunCollapsed}
              title={isPantunCollapsed ? "Buka teks pantun lengkap" : "Kecilkan banner pantun"}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-black/5 transition cursor-pointer"
            >
              {isPantunCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Teks Pantun Penuh (Hanya Tampil jika Tidak Di-collapse) */}
        {!isPantunCollapsed && (
          <div className="mt-1.5 pt-1.5 border-t border-black/5">
            <p
              className={`text-[11px] sm:text-xs font-bold whitespace-pre-line leading-relaxed italic ${
                isTargetReached ? "text-white" : "text-amber-950"
              }`}
            >
              “
              {pantunText ||
                "Makan bakso kuahnya pedas,\nEs batu kristal dinginnya pas!\nTinggal beberapa cup kerja cerdas,\nRezeki berkah mengalir deras! 🧊🔥"}
              ”
            </p>
          </div>
        )}
      </div>
    </>
  );
});
