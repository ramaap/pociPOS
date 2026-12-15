"use client";

import React from "react";
import type { RingkasanDTO } from "@/lib/finance/ringkasan";

function SummaryHeadline({ headline }: { headline: RingkasanDTO["headline"] }) {
  const cls = headline.tone === "rugi" ? "bg-rose-50 text-rose-800 border-rose-200" : "bg-emerald-50 text-emerald-800 border-emerald-200";
  return <p className={`rounded-2xl border p-4 text-sm font-bold ${cls}`}>{headline.text}</p>;
}

export default React.memo(SummaryHeadline);
