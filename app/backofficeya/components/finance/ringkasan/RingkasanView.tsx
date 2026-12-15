"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { formatRp, type RingkasanDTO } from "@/lib/finance/ringkasan";
import KpiCard from "./KpiCard";
import SummaryHeadline from "./SummaryHeadline";
import DailyRevenueChart from "./DailyRevenueChart";

interface Props { data: RingkasanDTO | undefined; aiInsight: string | undefined; loading: boolean; }

function RingkasanView({ data, aiInsight, loading }: Props) {
  if (!data) {
    return <p className="text-sm text-slate-500">{loading ? "Memuat ringkasan..." : "Data ringkasan belum tersedia."}</p>;
  }
  const { omzet, labaBersih, kas, cup } = data;

  return (
    <div className="space-y-4">
      <SummaryHeadline headline={data.headline} />
      {aiInsight && (
        <p className="flex items-start gap-2 text-xs text-purple-900 bg-purple-50/80 border border-purple-200/70 rounded-xl p-3">
          <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
          <span>{aiInsight}</span>
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Omzet" value={formatRp(omzet.value)} sub={`Target ${formatRp(omzet.target)} · ${omzet.progressPct}%`}>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={omzet.progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, omzet.progressPct)}%` }} />
          </div>
        </KpiCard>
        <KpiCard
          label={labaBersih.isProfit ? "Laba bersih" : "Rugi bersih"}
          value={formatRp(Math.abs(labaBersih.value))}
          valueClass={labaBersih.isProfit ? "text-emerald-700" : "text-rose-600"}
          sub={`setelah HPP ${formatRp(labaBersih.hpp)} + beban ${formatRp(labaBersih.beban)}`}
        />
        <KpiCard label="Kas tersedia" value={formatRp(kas.total)} sub={`Bank QRIS+Online ${formatRp(kas.bankQris)} · Peti cash ${formatRp(kas.petiCash)}`}>
          <p className="text-[10px] text-slate-400">Kas = uang yang ada sekarang, bukan laba.</p>
        </KpiCard>
        <KpiCard label="Cup terjual" value={cup.total.toLocaleString("id-ID")} sub={`${cup.nota} nota · ${cup.gratis} cup gratis`} />
      </div>

      <DailyRevenueChart daily={data.daily} />
    </div>
  );
}

export default React.memo(RingkasanView);
