"use client";

import React from "react";
import { RefreshCw, Receipt, Trash2 } from "lucide-react";

interface ExpenseModalProps {
  outletName?: string;
  expenseCategory: string;
  onChangeCategory: (cat: string) => void;
  expenseDescription: string;
  onChangeDescription: (desc: string) => void;
  expenseAmount: string;
  onChangeAmount: (amt: string) => void;
  expenseMessage: string | null;
  expenseLoading: boolean;
  todayExpenses: any[];
  todayExpenseTotal: number;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onDeleteExpense: (id: string) => void;
}

export default function ExpenseModal({
  outletName,
  expenseCategory,
  onChangeCategory,
  expenseDescription,
  onChangeDescription,
  expenseAmount,
  onChangeAmount,
  expenseMessage,
  expenseLoading,
  todayExpenses,
  todayExpenseTotal,
  onClose,
  onSubmit,
  onDeleteExpense,
}: ExpenseModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-md border border-slate-200 my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold text-base shadow-xs">
              💸
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                Catat Pengeluaran Kasir
              </h3>
              <p className="text-[11px] text-emerald-700 font-bold">
                {outletName || "Booth Kasir"}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup modal pengeluaran"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>

        {/* Quick Presets Buttons (Es Batu, Gas, Galon, Sedotan/Kresek, dll) */}
        <div className="mt-4">
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            Pilih Kategori Cepat (1-Klik):
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                onChangeCategory("es_batu");
                onChangeDescription("Beli Es Batu Kristal");
              }}
              className={`p-2.5 rounded-xl text-left border text-xs font-bold transition flex flex-col gap-1 cursor-pointer ${
                expenseCategory === "es_batu"
                  ? "bg-sky-50 border-sky-400 text-sky-950 ring-2 ring-sky-300"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="text-lg">🧊</span>
              <span className="truncate">Es Batu</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeCategory("gas");
                onChangeDescription("Refill Gas LPG 3kg");
              }}
              className={`p-2.5 rounded-xl text-left border text-xs font-bold transition flex flex-col gap-1 cursor-pointer ${
                expenseCategory === "gas"
                  ? "bg-orange-50 border-orange-400 text-orange-950 ring-2 ring-orange-300"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="text-lg">🔥</span>
              <span className="truncate">Gas LPG</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeCategory("air_galon");
                onChangeDescription("Beli Air Galon Mineral");
              }}
              className={`p-2.5 rounded-xl text-left border text-xs font-bold transition flex flex-col gap-1 cursor-pointer ${
                expenseCategory === "air_galon"
                  ? "bg-blue-50 border-blue-400 text-blue-950 ring-2 ring-blue-300"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="text-lg">💧</span>
              <span className="truncate">Air Galon</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeCategory("kemasan");
                onChangeDescription("Beli Sedotan & Kantong Kresek");
              }}
              className={`p-2.5 rounded-xl text-left border text-xs font-bold transition flex flex-col gap-1 cursor-pointer ${
                expenseCategory === "kemasan"
                  ? "bg-emerald-50 border-emerald-400 text-emerald-950 ring-2 ring-emerald-300"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="text-lg">🥤</span>
              <span className="truncate">Sedotan/Kresek</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeCategory("kebersihan");
                onChangeDescription("Beli Sabun Cuci & Tissue");
              }}
              className={`p-2.5 rounded-xl text-left border text-xs font-bold transition flex flex-col gap-1 cursor-pointer ${
                expenseCategory === "kebersihan"
                  ? "bg-purple-50 border-purple-400 text-purple-950 ring-2 ring-purple-300"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="text-lg">🧹</span>
              <span className="truncate">Kebersihan</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeCategory("lainnya");
                onChangeDescription("");
              }}
              className={`p-2.5 rounded-xl text-left border text-xs font-bold transition flex flex-col gap-1 cursor-pointer ${
                expenseCategory === "lainnya"
                  ? "bg-amber-50 border-amber-400 text-amber-950 ring-2 ring-amber-300"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="text-lg">📦</span>
              <span className="truncate">Lain-lain</span>
            </button>
          </div>
        </div>

        {/* Form Input */}
        <form onSubmit={onSubmit} className="space-y-3 mt-4">
          <div>
            <label htmlFor="expense-desc" className="text-xs font-bold text-slate-700 block mb-1">
              Keterangan Pengeluaran *:
            </label>
            <input
              id="expense-desc"
              name="expenseDescription"
              type="text"
              required
              placeholder="Contoh: Beli Es Batu 2 Bal"
              value={expenseDescription}
              onChange={(e) => onChangeDescription(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label htmlFor="expense-amount" className="text-xs font-bold text-slate-700 block mb-1">
              Nominal Biaya (Rp) *:
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-slate-400">
                Rp
              </span>
              <input
                id="expense-amount"
                name="expenseAmount"
                type="number"
                required
                min="500"
                step="500"
                placeholder="Contoh: 20000"
                value={expenseAmount}
                onChange={(e) => onChangeAmount(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono font-black text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {/* Quick Amount Chips */}
            <div className="flex items-center gap-1.5 flex-wrap mt-2">
              <span className="text-[10px] font-bold text-slate-400">Pilih Cepat:</span>
              {[5000, 10000, 15000, 20000, 25000, 50000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => onChangeAmount(String(amt))}
                  className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 border border-slate-200 transition cursor-pointer"
                >
                  {amt.toLocaleString("id-ID")}
                </button>
              ))}
            </div>
          </div>

          {expenseMessage && (
            <p
              className={`text-xs font-bold text-center py-1 ${
                expenseMessage.includes("✅") ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {expenseMessage}
            </p>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={expenseLoading}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-amber-200 text-slate-950 font-bold text-xs shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {expenseLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Receipt className="w-4 h-4" />
              )}
              <span>Simpan Biaya</span>
            </button>
          </div>
        </form>

        {/* List Riwayat Kas Keluar Hari Ini */}
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold text-slate-800">
              Riwayat Kas Keluar Hari Ini ({todayExpenses.length})
            </span>
            <span className="font-mono font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
              Total: Rp {todayExpenseTotal.toLocaleString("id-ID")}
            </span>
          </div>

          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 text-xs">
            {todayExpenses.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-3 text-center">
                Belum ada pengeluaran kas dicatat hari ini
              </p>
            ) : (
              todayExpenses.map((exp: any) => (
                <div
                  key={exp.id}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-slate-900">{exp.description}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {new Date(exp.date).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      •{" "}
                      <span>
                        {({
                          es_batu: "Es Batu",
                          gas: "Gas LPG",
                          air_galon: "Air Galon",
                          kemasan: "Sedotan/Kresek",
                          kebersihan: "Kebersihan",
                          lainnya: "Lainnya",
                        } as Record<string, string>)[exp.category] ||
                          exp.category.replace(/_/g, " ")}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-rose-700">
                      - Rp {exp.amount.toLocaleString("id-ID")}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                      title="Hapus Biaya"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
