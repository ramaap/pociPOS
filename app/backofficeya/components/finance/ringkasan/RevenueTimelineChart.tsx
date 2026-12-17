"use client";

import React from "react";
import { formatRp } from "@/lib/finance/ringkasan";

const svgW = 860;
const svgH = 260;
const padL = 72;
const padR = 24;
const padT = 24;
const padB = 40;
const plotW = svgW - padL - padR;
const plotH = svgH - padT - padB;

function RevenueTimelineChart({ timeline, forecast }: { timeline: any[]; forecast?: any }) {
  const count = timeline.length;
  if (count === 0) {
    return <div className="py-20 text-center text-slate-400 text-xs">Belum ada data timeline transaksi di rentang waktu ini</div>;
  }
  const future: any[] = forecast?.future || [];
  const predByDate = new Map<string, number>((forecast?.accuracy?.days || []).map((d: any) => [d.date, d.predicted]));
  const slots = count + future.length;
  const hasBand = forecast?.accuracy?.bandStdDev != null;

  const maxVal =
    Math.max(
      ...timeline.map((t) => Math.max(t.revenue || 0, t.target || 0, predByDate.get(t.date) || 0)),
      ...future.map((f) => f.upper),
      100000
    ) * 1.15;
  const getX = (i: number) => (slots <= 1 ? padL + plotW / 2 : padL + (i / (slots - 1)) * plotW);
  const getY = (val: number) => padT + plotH - (Math.max(0, val) / maxVal) * plotH;

  const predPts: { x: number; y: number }[] = [];
  timeline.forEach((t, i) => {
    const p = predByDate.get(t.date);
    if (p !== undefined) predPts.push({ x: getX(i), y: getY(p) });
  });
  future.forEach((f, j) => predPts.push({ x: getX(count + j), y: getY(f.predicted) }));
  const predPathD = predPts.length ? `M ${predPts.map((c) => `${c.x} ${c.y}`).join(" L ")}` : "";

  const revCoords = timeline.map((t, i) => ({ x: getX(i), y: getY(t.revenue), val: t.revenue, label: t.label, target: t.target, pred: predByDate.get(t.date) }));
  const revPathD = `M ${revCoords.map((c) => `${c.x} ${c.y}`).join(" L ")}`;
  const targetPathD = `M ${revCoords.map((c) => `${c.x} ${getY(c.target)}`).join(" L ")}`;

  const bandPoly = hasBand && future.length
    ? [
        ...future.map((f, j) => `${getX(count + j)},${getY(f.upper)}`),
        ...future.map((f, j) => `${getX(count + future.length - 1 - j)},${getY(future[future.length - 1 - j].lower)}`),
      ].join(" ")
    : "";

  const yTicks = [0, 0.33, 0.66, 1].map((p) => {
    const v = Math.round(maxVal * p);
    return { y: getY(v), label: formatRp(v) };
  });
  const xLabels = [
    ...timeline.map((t, i) => ({ x: getX(i), label: t.label })),
    ...future.map((f, j) => ({ x: getX(count + j), label: f.label })),
  ].filter((_, i) => (slots <= 7 ? true : i % Math.ceil(slots / 7) === 0 || i === slots - 1));
  const todayX = future.length ? getX(count - 1) : null;

  return (
    <div className="relative w-full overflow-x-auto pt-2">
      {forecast?.insufficientData && (
        <p className="text-[11px] text-amber-600 mb-2">
          Data baru {forecast.openDaysHistory} hari buka; indeks hari belum dipakai (butuh {forecast.minDaysForSeasonality}).
        </p>
      )}
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto min-w-[650px] overflow-visible">
        {yTicks.map((t, idx) => (
          <g key={idx}>
            <line x1={padL} y1={t.y} x2={svgW - padR} y2={t.y} stroke="#f1f5f9" strokeDasharray="4 4" strokeWidth="1" />
            <text x={padL - 10} y={t.y + 4} textAnchor="end" fontSize="10" fill="#94a3b8" fontFamily="monospace">{t.label}</text>
          </g>
        ))}
        {bandPoly && <polygon points={bandPoly} fill="#f97316" fillOpacity="0.10" />}
        {todayX !== null && (
          <g>
            <line x1={todayX} y1={padT} x2={todayX} y2={padT + plotH} stroke="#94a3b8" strokeDasharray="2 3" strokeWidth="1" />
            <text x={todayX} y={padT - 8} textAnchor="middle" fontSize="10" fill="#64748b" fontWeight="600">Hari ini</text>
          </g>
        )}
        <path d={targetPathD} fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="5 4" />
        {predPathD && <path d={predPathD} fill="none" stroke="#f97316" strokeWidth="1.8" strokeDasharray="3 3" />}
        <path d={revPathD} fill="none" stroke="#2563eb" strokeWidth="2.5" />
        {revCoords.map((c, i) => (
          <g key={i} className="group cursor-pointer">
            <circle cx={c.x} cy={c.y} r="4" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
            <title>{`${c.label}: Penjualan ${formatRp(c.val)} | Target ${formatRp(c.target)}${c.pred !== undefined ? ` | Prediksi ${formatRp(c.pred)}` : ""}`}</title>
          </g>
        ))}
        {future.map((f, j) => (
          <g key={f.date}>
            <circle cx={getX(count + j)} cy={getY(f.predicted)} r="3.5" fill="#f97316" stroke="#ffffff" strokeWidth="1.5" />
            <title>{`${f.label}: Prediksi ${formatRp(f.predicted)}${hasBand ? ` (${formatRp(f.lower)} - ${formatRp(f.upper)})` : ""}`}</title>
          </g>
        ))}
        {xLabels.map((c, i) => (
          <text key={i} x={c.x} y={svgH - 10} textAnchor="middle" fontSize="10" fill="#64748b" fontWeight="600">{c.label}</text>
        ))}
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-6 mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600">
        <div className="flex items-center gap-2"><span className="w-3.5 h-1 bg-blue-600 rounded"></span><span>Omset Riil (Actual Revenue)</span></div>
        <div className="flex items-center gap-2"><span className="w-3.5 h-1 bg-emerald-500 rounded border-dashed border-t-2 border-emerald-500"></span><span>Target Perusahaan</span></div>
        <div className="flex items-center gap-2"><span className="w-3.5 h-3 bg-amber-500/20 border border-amber-500/70 rounded-xs"></span><span>Prediksi 7 hari buka{hasBand ? " (±1 SD)" : ""}</span></div>
      </div>
    </div>
  );
}

export default React.memo(RevenueTimelineChart);
