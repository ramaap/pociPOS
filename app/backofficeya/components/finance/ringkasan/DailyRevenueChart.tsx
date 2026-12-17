"use client";

import React, { useId } from "react";
import { formatRp, type RingkasanDaily } from "@/lib/finance/ringkasan";

const W = 400;
const MAX_BAR = 26;
const H = 130;

function DailyRevenueChart({ daily }: { daily: RingkasanDaily[] }) {
  const hatchId = useId();
  if (daily.length === 0) return <p className="text-xs text-slate-500">Belum ada data harian.</p>;
  const max = Math.max(1, ...daily.map((d) => Math.max(d.revenue, d.target)));
  const y = (v: number) => H - (v / max) * H;
  const SLOT = W / daily.length;
  const BAR = Math.min(MAX_BAR, SLOT * 0.65);
  const labelEvery = Math.ceil(daily.length / 10);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-2">
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
        <span className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px]">Omzet harian vs target</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500" />Omzet</span>
        <span className="flex items-center gap-1"><span className="w-3 border-t-2 border-dashed border-slate-700" />Target</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-slate-200" />Tutup</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full h-auto" role="img" aria-label="Grafik omzet harian dibanding target">
        <defs>
          <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#94a3b8" strokeWidth="2" />
          </pattern>
        </defs>
        {daily.map((d, i) => {
          const x = i * SLOT;
          return (
            <g key={d.date}>
              <title>{`${d.label}: ${d.isClosed ? "Tutup" : `${formatRp(d.revenue)} / target ${formatRp(d.target)}`}`}</title>
              {d.isClosed ? (
                <>
                  <rect x={x + 2} y={0} width={SLOT - 4} height={H} fill={`url(#${hatchId})`} opacity={0.5} />
                  <text x={x + SLOT / 2} y={H / 2} textAnchor="middle" fontSize="9" fill="#475569">Tutup</text>
                </>
              ) : (
                <line x1={x + 2} x2={x + SLOT - 2} y1={y(d.target)} y2={y(d.target)} stroke="#334155" strokeWidth="1.5" strokeDasharray="3 2" />
              )}
              {d.revenue > 0 && (
                <rect x={x + (SLOT - BAR) / 2} y={y(d.revenue)} width={BAR} height={H - y(d.revenue)} fill="#10b981" rx="2" />
              )}
              {i % labelEvery === 0 && (
                <text x={x + SLOT / 2} y={H + 15} textAnchor="middle" fontSize="9" fill="#64748b">{d.label}</text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default React.memo(DailyRevenueChart);
