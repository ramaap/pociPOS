"use client";

import React from "react";
import { formatRp } from "@/lib/finance/ringkasan";

const W = 400;
const H = 120;
const MAX_BAR = 40;
const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function Bars({ items, max, baseline }: { items: { key: string; label: string; v: number; grey?: boolean; tip: string; top?: string }[]; max: number; baseline?: number }) {
  const slot = W / items.length;
  const bar = Math.min(MAX_BAR, slot * 0.65);
  const y = (v: number) => H - (v / max) * H;
  const every = Math.ceil(items.length / 12);
  return (
    <svg viewBox={`0 0 ${W} ${H + 36}`} className="w-full h-auto">
      {items.map((it, i) => {
        const x = i * slot + (slot - bar) / 2;
        return (
          <g key={it.key}>
            <rect x={x} y={y(it.v)} width={bar} height={H - y(it.v)} rx="2" fill={it.grey ? "#e2e8f0" : "#2563eb"}><title>{it.tip}</title></rect>
            {it.top && <text x={x + bar / 2} y={y(it.v) - 3} textAnchor="middle" fontSize="9" fill="#475569">{it.top}</text>}
            {i % every === 0 && <text x={x + bar / 2} y={H + 12} textAnchor="middle" fontSize="9" fill="#64748b">{it.label}</text>}
          </g>
        );
      })}
      {baseline !== undefined && <line x1="0" x2={W} y1={y(baseline)} y2={y(baseline)} stroke="#334155" strokeDasharray="4 3" strokeWidth="1" />}
    </svg>
  );
}

function SeasonalityChart({ forecast }: { forecast?: any }) {
  if (!forecast) return <p className="text-xs text-slate-500 py-10 text-center">Data seasonality belum tersedia.</p>;
  const wd: any[] = forecast.seasonality.weekday;
  const hours: any[] = forecast.seasonality.hour;
  const used = hours.filter((h) => h.txCount > 0).map((h) => h.hour);
  const hr = used.length ? hours.slice(Math.min(...used), Math.max(...used) + 1) : [];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="space-y-2">
        <h4 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Indeks hari (1.0 = rata-rata)</h4>
        {!forecast.weekdayIndexApplied && <p className="text-[11px] text-amber-600">Belum dipakai di prediksi (data {forecast.openDaysHistory} hari buka, butuh {forecast.minDaysForSeasonality}).</p>}
        <Bars
          max={Math.max(1.5, ...wd.map((r) => r.index))}
          baseline={1}
          items={wd.map((r) => ({ key: String(r.weekday), label: DAYS[r.weekday], v: r.index, grey: r.samples === 0, top: r.index.toFixed(2), tip: `${DAYS[r.weekday]}: indeks ${r.index.toFixed(2)} | rata-rata ${formatRp(r.avgRevenue)} | ${r.samples} hari` }))}
        />
        <p className="text-[11px] text-slate-500">{wd.map((r) => `${DAYS[r.weekday]} ${r.samples}h`).join(" · ")}</p>
      </div>
      <div className="space-y-2">
        <h4 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Porsi omzet per jam (%)</h4>
        {hr.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">Belum ada transaksi.</p>
        ) : (
          <Bars
            max={Math.max(1, ...hr.map((h) => h.sharePct))}
            items={hr.map((h) => ({ key: String(h.hour), label: `${h.hour}`, v: h.sharePct, tip: `Jam ${h.hour}: ${h.sharePct}% | ${formatRp(h.revenue)} | ${h.txCount} transaksi` }))}
          />
        )}
      </div>
    </div>
  );
}

export default React.memo(SeasonalityChart);
