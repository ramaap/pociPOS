"use client";

import React from "react";
import { formatRp } from "@/lib/finance/ringkasan";
import KpiCard from "./KpiCard";

const W = 600;
const H = 140;
const MAX_BAR = 18;

const pct = (v: number | null) => (v === null ? "-" : `${v}%`);

function ForecastAccuracyChart({ forecast }: { forecast?: any }) {
  const acc = forecast?.accuracy;
  if (!acc || acc.sampleDays < 3) {
    return <p className="text-xs text-slate-500 py-10 text-center">Belum cukup data untuk mengukur akurasi (min 3 hari)</p>;
  }
  const days: any[] = acc.days;
  const max = Math.max(1, ...days.map((d) => Math.max(d.actual, d.predicted)));
  const y = (v: number) => H - (v / max) * H;
  const slot = W / days.length;
  const bar = Math.min(MAX_BAR, slot * 0.4);
  const every = Math.ceil(days.length / 10);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard label="MAPE" value={pct(acc.mape)} sub="rata-rata selisih absolut / aktual" />
        <KpiCard label="Bias" value={acc.biasPct === null ? "-" : `${acc.biasPct > 0 ? "+" : ""}${acc.biasPct}%`} sub={acc.biasPct > 0 ? "cenderung kelebihan prediksi" : "cenderung kekurangan prediksi"} />
        <KpiCard label="Dalam ±15%" value={pct(acc.withinPct)} sub={`${acc.sampleDays} hari diuji`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full h-auto" role="img" aria-label="Aktual vs prediksi per hari">
        {days.map((d, i) => {
          const x = i * slot + slot / 2;
          return (
            <g key={d.date}>
              <rect x={x - bar} y={y(d.actual)} width={bar} height={H - y(d.actual)} fill="#2563eb"><title>{`${d.label}: aktual ${formatRp(d.actual)} | prediksi ${formatRp(d.predicted)}`}</title></rect>
              <rect x={x} y={y(d.predicted)} width={bar} height={H - y(d.predicted)} fill="#f97316"><title>{`${d.label}: aktual ${formatRp(d.actual)} | prediksi ${formatRp(d.predicted)}`}</title></rect>
              {i % every === 0 && <text x={x} y={H + 14} textAnchor="middle" fontSize="9" fill="#64748b">{d.label}</text>}
            </g>
          );
        })}
      </svg>
      <div className="flex items-center justify-center gap-6 text-xs font-semibold text-slate-600">
        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-blue-600" />Aktual</span>
        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-orange-500" />Prediksi</span>
      </div>
    </div>
  );
}

export default React.memo(ForecastAccuracyChart);
