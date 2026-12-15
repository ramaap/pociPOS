"use client";

import React from "react";
import { AlertOctagon } from "lucide-react";

export type ResetType = "reset_pos" | "reset_database";

interface Props {
  resetType: ResetType;
  targetOutlet: string;
  confirmText: string;
  setConfirmText: (v: string) => void;
  adminAuthPin: string;
  setAdminAuthPin: (v: string) => void;
  loading: boolean;
  statusMessage: string | null;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

function ResetConfirmModal({
  resetType, targetOutlet, confirmText, setConfirmText, adminAuthPin, setAdminAuthPin,
  loading, statusMessage, onSubmit, onClose,
}: Props) {
  const confirmed = confirmText.trim().toUpperCase() === "RESET" && adminAuthPin !== "";
  return (
    <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-extrabold text-sm text-rose-700 flex items-center gap-1.5">
            <AlertOctagon className="w-5 h-5 text-rose-600" />
            {resetType === "reset_pos" ? "Reset Operasional POS" : "Reset Total Database"}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 my-4">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
            <p className="font-bold">Peringatan Keamanan:</p>
            <p>
              {resetType === "reset_pos"
                ? "Tindakan ini akan menghapus seluruh data transaksi hari ini, pengeluaran kasir (es, gas, dll), dan shift closing untuk kedai terpilih."
                : "Tindakan ini akan menghapus seluruh database (termasuk semua pengeluaran) dan mengisi ulang data awal (seeding) untuk kebutuhan testing."}
            </p>
            {resetType === "reset_pos" && <p className="font-bold">Kedai: {targetOutlet}</p>}
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Ketik <span className="font-mono text-rose-600">RESET</span> untuk konfirmasi:
            </label>
            <input
              type="text"
              required
              placeholder="RESET"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Masukkan PIN Otorisasi Admin:</label>
            <input
              type="password"
              required
              placeholder="PIN Admin"
              value={adminAuthPin}
              onChange={(e) => setAdminAuthPin(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
            />
          </div>

          {statusMessage && <p className="text-xs font-bold text-center">{statusMessage}</p>}

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs">
              Batal
            </button>
            <button
              type="submit"
              disabled={loading || !confirmed}
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? "Mengeksekusi..." : "Konfirmasi Reset"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default React.memo(ResetConfirmModal);
