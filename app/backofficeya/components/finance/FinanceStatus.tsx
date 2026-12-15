import React from "react";

export const PERIOD_LABEL: Record<string, string> = {
  "30d": "30 Hari Terakhir",
  "7d": "7 Hari Terakhir",
  today: "Hari Ini",
  yesterday: "Kemarin",
  all: "Semua Waktu",
};

// Penanda muat ulang + pesan galat laporan keuangan (data lama tetap tampil saat reload).
export default function FinanceStatus({ loading, error }: { loading: boolean; error: string | null }) {
  return (
    <>
      {loading && <div className="h-1 w-40 mt-1 rounded bg-emerald-200 animate-pulse" role="status" aria-label="Memuat laporan" />}
      {error && <p className="text-xs font-bold text-rose-600 mt-1">{error}</p>}
    </>
  );
}
