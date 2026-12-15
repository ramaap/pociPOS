"use client";

import React from "react";
import { formatRp } from "@/lib/finance/ringkasan";
import type { ChannelsDTO } from "@/lib/online/report";
import KpiCard from "../ringkasan/KpiCard";
import PlatformTable from "./PlatformTable";
import ChannelCompare from "./ChannelCompare";

interface Props { channels: ChannelsDTO | undefined; loading: boolean; }

function OnlineChannelDashboard({ channels, loading }: Props) {
  if (!channels) {
    return <p className="text-sm text-slate-500">{loading ? "Memuat penjualan online..." : "Data penjualan online belum tersedia."}</p>;
  }
  const { online } = channels;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Omzet online kotor" value={formatRp(online.revenue)} sub={`sebelum potongan · promo ${formatRp(online.promoDiscount)}`} />
        <KpiCard label="Net diterima" value={formatRp(online.net)} valueClass="text-emerald-700" sub="setelah potongan · masuk bank QRIS" />
        <KpiCard label="Potongan platform" value={formatRp(online.cut)} valueClass="text-rose-600" sub="biaya platform, bukan kas" />
        <KpiCard label="Order online" value={String(online.orders)} sub={`${online.cups} cup · kemasan ${formatRp(online.packagingCost)}`} />
      </div>
      <PlatformTable platforms={channels.platforms} />
      <ChannelCompare channels={channels} />
    </div>
  );
}

export default React.memo(OnlineChannelDashboard);
