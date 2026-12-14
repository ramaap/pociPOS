"use client";

import React from "react";
import { CheckCircle2, X } from "lucide-react";

interface SugarSopModalProps {
  availableGulaStockMl: number;
  gulaJumboCupsLeft: number;
  isGulaLow: boolean;
  isGulaCritical: boolean;
  availableGulaPasirStockGram: number;
  gulaPasirBatchesLeft: number;
  isGulaPasirLow: boolean;
  isGulaPasirEmpty: boolean;
  isSugarRefilling: boolean;
  customSugarInput: string;
  onChangeCustomSugarInput: (val: string) => void;
  onPromptSugarRefillConfirm: (ml: number) => void;
  onSetSugarStock: (ml: number) => void;
  onClose: () => void;
}

export default function SugarSopModal({
  availableGulaStockMl,
  gulaJumboCupsLeft,
  isGulaLow,
  isGulaCritical,
  availableGulaPasirStockGram,
  gulaPasirBatchesLeft,
  isGulaPasirLow,
  isGulaPasirEmpty,
  isSugarRefilling,
  customSugarInput,
  onChangeCustomSugarInput,
  onPromptSugarRefillConfirm,
  onSetSugarStock,
  onClose,
}: SugarSopModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-md border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-xl shadow-sm">
              🍯
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 leading-tight">
                Seduhan &amp; Stok Cairan Gula
              </h3>
              <p className="text-xs text-slate-500">
                Standar SOP: 1 kg Gula Pasir + 1 Liter Air = ~1.600 ml Sirup Kental
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup modal stok cairan gula"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Stok Gula Saat Ini */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">Sisa Cairan Gula di Kedai:</span>
            <span
              className={`text-xs font-black px-2 py-0.5 rounded-full uppercase ${
                isGulaCritical
                  ? "bg-rose-100 text-rose-700"
                  : isGulaLow
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {isGulaCritical ? "Kritis" : isGulaLow ? "Perlu Re-Brew" : "Stok Aman"}
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900">
              {(availableGulaStockMl / 1000).toFixed(2)}{" "}
              <span className="text-sm font-bold text-slate-500">Liter</span>
            </div>
            <div className="text-xs font-mono font-bold text-slate-500">
              {Math.round(availableGulaStockMl).toLocaleString("id-ID")} ml
            </div>
          </div>

          {/* Progress Bar (Kapasitas rujukan 2.000 ml) */}
          <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                isGulaCritical ? "bg-rose-600" : isGulaLow ? "bg-amber-500" : "bg-emerald-600"
              }`}
              style={{ width: `${Math.min(100, Math.max(0, (availableGulaStockMl / 2000) * 100))}%` }}
            />
          </div>

          {/* Kalkulasi Porsi Cup */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">
                Cup Jumbo Normal (50 ml)
              </span>
              <span
                className={`text-base font-black font-mono ${
                  isGulaLow ? "text-amber-800" : "text-emerald-800"
                }`}
              >
                ~{gulaJumboCupsLeft} Cup
              </span>
            </div>
            <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">
                Cup Reguler Normal (40 ml)
              </span>
              <span className="text-base font-black font-mono text-slate-800">
                ~{Math.floor(availableGulaStockMl / 40)} Cup
              </span>
            </div>
          </div>
        </div>

        {/* Status Stok Gula Pasir di Kedai (Bahan Baku Masak) */}
        <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/90 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
              <span>🍬</span>
              <span>Stok Gula Pasir di Kedai (Bahan Masak):</span>
            </span>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                isGulaPasirEmpty
                  ? "bg-rose-100 text-rose-700"
                  : isGulaPasirLow
                  ? "bg-amber-200 text-amber-900"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {isGulaPasirEmpty ? "Habis (< 1 kg)" : isGulaPasirLow ? "Menipis" : "Tersedia"}
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-xl sm:text-2xl font-black font-mono text-amber-950">
              {(availableGulaPasirStockGram / 1000).toLocaleString("id-ID", {
                maximumFractionDigits: 1,
              })}{" "}
              <span className="text-xs font-bold text-amber-800">kg</span>
            </div>
            <div className="text-xs font-mono font-bold text-amber-800">
              {availableGulaPasirStockGram.toLocaleString("id-ID")} gram
            </div>
          </div>
          <p className="text-[11px] text-amber-900/90 font-medium">
            Cukup untuk memasak <strong>~{gulaPasirBatchesLeft} kali</strong> sirup gula (1 batch =
            1.000 gr).
          </p>
        </div>

        {/* Ringkasan SOP Re-Brewing Gula Cair */}
        <div className="p-3 bg-amber-50/80 rounded-2xl border border-amber-200/80 text-[11px] text-amber-950 space-y-1.5">
          <div className="font-extrabold flex items-center gap-1.5 text-amber-900">
            <span>⏱️</span>
            <span>SOP Standar Larutan Gula (Simple Syrup): ~15–20 Menit</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-amber-900/90 pl-1">
            <li>
              <strong>1. Takaran</strong>: 1 kg Gula Pasir → menghasilkan{" "}
              <strong>1 Liter (1.000 ml) Gula Cair</strong>.
            </li>
            <li>
              <strong>2. Didihkan Air</strong>: Rebus air sampai mendidih (100°C) di panci.
            </li>
            <li>
              <strong>3. Tuang &amp; Aduk</strong>: Kecilkan api, tuang gula pasir bertahap sambil
              diaduk hingga larut bening sempurna tanpa butiran.
            </li>
            <li>
              <strong>4. Hasil</strong>: 1.000 ml gula cair memotong 1.000 gr (1 kg) Gula Pasir di
              stok kedai.
            </li>
          </ul>
        </div>

        {/* Tombol Aksi Isi Ulang Cepat */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={isSugarRefilling}
            onClick={() => onPromptSugarRefillConfirm(1000)}
            className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
          >
            <CheckCircle2 className="w-5 h-5 text-amber-100" />
            <span>
              {isSugarRefilling
                ? "Menyimpan ke Sistem..."
                : "Selesai Masak 1 Batch (Tambah +1.000 ml / 1L)"}
            </span>
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={isSugarRefilling}
              onClick={() => onPromptSugarRefillConfirm(1000)}
              className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 transition cursor-pointer disabled:opacity-50"
            >
              + 1.000 ml (1 Kg Gula)
            </button>
            <button
              type="button"
              disabled={isSugarRefilling}
              onClick={() => onPromptSugarRefillConfirm(2000)}
              className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 transition cursor-pointer disabled:opacity-50"
            >
              + 2.000 ml (2 Kg Gula)
            </button>
          </div>
        </div>

        {/* Form Penyesuaian Manual (ml) */}
        <div className="pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Atur Total Stok Cairan Gula Fisik (ml):
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              max="50000"
              step="10"
              value={customSugarInput}
              onChange={(e) => onChangeCustomSugarInput(e.target.value)}
              className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
              placeholder="Contoh: 1600"
            />
            <button
              type="button"
              disabled={isSugarRefilling}
              onClick={() => {
                const num = Number(customSugarInput);
                if (isNaN(num) || num < 0) {
                  alert("Masukkan angka volume cairan gula yang valid (minimal 0 ml).");
                  return;
                }
                onSetSugarStock(num);
              }}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
