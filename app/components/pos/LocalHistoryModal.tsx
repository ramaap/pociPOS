"use client";

import React from "react";
import { X } from "lucide-react";
import { getPendingTransactions } from "@/lib/offline-sync";
import { formatRupiah } from "./types";
import { isCash, isQrisSide } from "@/lib/finance/payment";

interface LocalSaleRecord {
  offlineId: string;
  orderId: string;
  timestamp: string | number;
  paymentMethod: "Cash" | "QRIS" | string;
  totalAmount: number;
  items: Array<{
    name: string;
    quantity: number;
  }>;
}

interface LocalHistoryModalProps {
  outletId: string;
  outletName?: string;
  getLocalSaleHistory: (outletId: string) => LocalSaleRecord[];
  onClose: () => void;
}

export default function LocalHistoryModal({
  outletId,
  outletName,
  getLocalSaleHistory,
  onClose,
}: LocalHistoryModalProps) {
  const localHistory = getLocalSaleHistory(outletId);
  const pendingIds = new Set(getPendingTransactions().map((t) => t.offlineId));
  const totalCash = localHistory
    .filter((r) => isCash(r.paymentMethod))
    .reduce((s, r) => s + r.totalAmount, 0);
  const totalQris = localHistory
    .filter((r) => isQrisSide(r.paymentMethod))
    .reduce((s, r) => s + r.totalAmount, 0);
  const totalCupsLocal = localHistory.reduce(
    (s, r) =>
      s +
      r.items.reduce(
        (is, it) => is + (it.name.includes("Topping") ? 0 : it.quantity),
        0
      ),
    0
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-md border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="font-extrabold text-base text-slate-900">
              Riwayat Checkout Lokal (Tablet)
            </h3>
            <p className="text-xs text-slate-500">
              Catatan transaksi hari ini di {outletName || "kedai"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 my-3 shrink-0 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-slate-500 font-bold">Total Order</div>
            <div className="font-black text-slate-900 text-sm">
              {localHistory.length} ({totalCupsLocal} cup)
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-emerald-700 font-bold">Cash</div>
            <div className="font-black text-emerald-950 text-sm font-mono">
              {formatRupiah(totalCash)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
            <div className="text-sky-700 font-bold">QRIS + Online</div>
            <div className="font-black text-sky-950 text-sm font-mono">
              {formatRupiah(totalQris)}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {localHistory.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400 font-semibold">
              Belum ada transaksi tercatat di memori lokal tablet hari ini.
            </div>
          ) : (
            localHistory.map((rec) => {
              const isPending = pendingIds.has(rec.offlineId);
              return (
                <div
                  key={rec.offlineId}
                  className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono font-bold text-slate-900">
                      <span>{rec.orderId}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-600">
                        {new Date(rec.timestamp).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isCash(rec.paymentMethod)
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-sky-100 text-sky-800"
                        }`}
                      >
                        {rec.paymentMethod}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isPending
                            ? "bg-amber-200 text-amber-950"
                            : "bg-emerald-600 text-white"
                        }`}
                      >
                        {isPending ? "Offline (Antrean)" : "Tersinkron ✓"}
                      </span>
                    </div>
                  </div>
                  <div className="text-slate-700">
                    {rec.items.map((it, idx) => (
                      <span key={idx}>
                        {idx > 0 ? ", " : ""}
                        <strong>{it.quantity}x</strong> {it.name}
                      </span>
                    ))}
                  </div>
                  <div className="font-mono font-black text-slate-900 text-right">
                    {formatRupiah(rec.totalAmount)}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 mt-3 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
