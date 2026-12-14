"use client";

import React from "react";
import { CheckCircle2, X } from "lucide-react";
import { RawMaterialStock } from "./types";

interface BrewPremixModalProps {
  premixJasmineMaterial?: RawMaterialStock;
  premixVanillaMaterial?: RawMaterialStock;
  premixJasmineMl: number;
  premixVanillaMl: number;
  rawMaterials: RawMaterialStock[];
  brewTeaType: "jasmine" | "vanilla";
  onChangeBrewTeaType: (type: "jasmine" | "vanilla") => void;
  isBrewingTea: boolean;
  onRefillBrewBatch: (ml: number) => void;
  onClose: () => void;
}

export default function BrewPremixModal({
  premixJasmineMaterial,
  premixVanillaMaterial,
  premixJasmineMl,
  premixVanillaMl,
  rawMaterials,
  brewTeaType,
  onChangeBrewTeaType,
  isBrewingTea,
  onRefillBrewBatch,
  onClose,
}: BrewPremixModalProps) {
  const jasmineSachet =
    rawMaterials.find((m) => m.name.toLowerCase().includes("teh jasmine jumbo"))?.current_stock ?? 0;
  const vanillaSachet =
    rawMaterials.find((m) => m.name.toLowerCase().includes("teh vanilla jumbo"))?.current_stock ?? 0;

  return (
    <div className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-md border border-slate-200 space-y-4 my-auto">
        {/* Header Modal */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center text-xl shadow-xs">
              🫖
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Dispenser &amp; Re-Brewing Teh
              </h3>
              <p className="text-xs text-slate-500">
                Kapasitas Standar: 1 Batch = 8.000 ml (8 Liter)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Dispenser Saat Ini */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <span className="text-xs font-bold text-slate-600 block">
            Sisa Larutan Premix di Kedai:
          </span>
          {(
            [
              { label: "Jasmine", mat: premixJasmineMaterial, ml: premixJasmineMl },
              { label: "Vanilla", mat: premixVanillaMaterial, ml: premixVanillaMl },
            ] as const
          ).map(({ label, mat, ml }) => (
            <div key={label} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-800">Premix {label}</span>
                {mat ? (
                  <span
                    className={`text-xs font-black px-2 py-0.5 rounded-full uppercase ${
                      ml <= 1500
                        ? "bg-rose-100 text-rose-700"
                        : ml <= 3000
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {ml <= 1500 ? "Kritis" : ml <= 3000 ? "Perlu Re-Brew" : "Stok Aman"}
                  </span>
                ) : (
                  <span className="text-xs font-bold text-slate-400">belum terdaftar</span>
                )}
              </div>
              {mat && (
                <>
                  <div className="flex items-baseline justify-between">
                    <div className="text-xl font-black font-mono text-slate-900">
                      {(ml / 1000).toFixed(2)}{" "}
                      <span className="text-xs font-bold text-slate-500">Liter</span>
                    </div>
                    <div className="text-xs font-mono font-bold text-slate-500">
                      {Math.round(ml).toLocaleString("id-ID")} ml · ~{Math.floor(ml / 200)} Jumbo / ~
                      {Math.floor(ml / 180)} Reguler
                    </div>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        ml <= 1500 ? "bg-rose-600" : ml <= 3000 ? "bg-amber-500" : "bg-emerald-600"
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, (ml / 8000) * 100))}%` }}
                    />
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Pilih Jenis Teh yang Diseduh */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangeBrewTeaType("jasmine")}
            className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
              brewTeaType === "jasmine"
                ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200 text-emerald-950"
                : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <div className="text-xs font-extrabold">🌼 Teh Jasmine Jumbo</div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Stok kedai: <strong>{jasmineSachet}</strong> sachet
            </div>
          </button>
          <button
            type="button"
            onClick={() => onChangeBrewTeaType("vanilla")}
            className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
              brewTeaType === "vanilla"
                ? "bg-amber-50 border-amber-500 ring-2 ring-amber-200 text-amber-950"
                : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <div className="text-xs font-extrabold">🍦 Teh Vanilla Jumbo</div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Stok kedai: <strong>{vanillaSachet}</strong> sachet
            </div>
          </button>
        </div>

        {/* Ringkasan SOP Re-Brewing 8L */}
        <div className="p-3 bg-amber-50/80 rounded-2xl border border-amber-200/80 text-[11px] text-amber-950 space-y-1.5">
          <div className="font-extrabold flex items-center gap-1.5 text-amber-900">
            <span>⏱️</span>
            <span>SOP Standar Pembuatan 1 Batch (8 Liter): ~50–60 Menit</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-amber-900/90 pl-1">
            <li>
              <strong>1. Takaran</strong>: <strong>4 Sachet Teh Jumbo</strong> (Jasmine / Vanilla)
              + <strong>8 Liter</strong> Air Mendidih (1 sachet = 2.000 ml).
            </li>
            <li>
              <strong>2. Ekstraksi / Seduh Teh</strong>: 15 menit, panci tertutup rapat.
            </li>
            <li>
              <strong>3. Angkat &amp; Tiriskan</strong>: Angkat sachet teh (jangan diperas keras).
            </li>
            <li>
              <strong>4. Pendinginan Siap Saji</strong>: 15–25 menit (bisa gunakan ice bath).
              Otomatis memotong stok sachet di kedai.
            </li>
          </ul>
        </div>

        {/* Tombol Aksi Isi Ulang Cepat */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={isBrewingTea}
            onClick={() => onRefillBrewBatch(8000)}
            className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
          >
            <CheckCircle2 className="w-5 h-5 text-amber-300" />
            <span>
              {isBrewingTea
                ? "Menyimpan..."
                : "Selesai Seduh Baru (8.000 ml · Potong 4 Sachet)"}
            </span>
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={isBrewingTea}
              onClick={() => onRefillBrewBatch(2000)}
              className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 transition cursor-pointer disabled:opacity-50"
            >
              + 2.000 ml (1 Sachet)
            </button>
            <button
              type="button"
              disabled={isBrewingTea}
              onClick={() => onRefillBrewBatch(4000)}
              className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 transition cursor-pointer disabled:opacity-50"
            >
              + 4.000 ml (2 Sachet)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
