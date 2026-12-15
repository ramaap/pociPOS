// Laporan per channel (O5). Murni: angka dari snapshot per transaksi, tidak dihitung ulang dari potongan saat ini.
export interface ReportItem { quantity: number; product?: { name?: string | null } | null }
export interface ReportTx {
  payment_method: string | null;
  total_amount: number;
  status?: string | null;
  platform_code?: string | null;
  platform_name?: string | null;
  gross_amount?: number | null;
  promo_discount?: number | null;
  platform_cut_amount?: number | null;
  net_amount?: number | null;
  packaging_cost?: number | null;
  items: ReportItem[];
}

export interface PlatformRow { code: string; name: string; orders: number; cups: number; revenue: number; net: number; cut: number; avgOrder: number; hpp: number; packagingCost: number }
export interface ChannelsDTO {
  offline: { orders: number; cups: number; revenue: number };
  online: { orders: number; cups: number; gross: number; promoDiscount: number; revenue: number; cut: number; net: number; packagingCost: number };
  platforms: PlatformRow[];
  wasteOnline: { orders: number; hpp: number; packagingCost: number };
}

export const isCupItem = (name: string | null | undefined) => !(name || "").toLowerCase().includes("topping");
const cupsOf = (tx: ReportTx) => tx.items.reduce((s, i) => s + (isCupItem(i.product?.name) ? i.quantity || 0 : 0), 0);
const isOnline = (tx: ReportTx) => tx.payment_method === "Online";
const isCancelled = (tx: ReportTx) => tx.status === "cancelled";
// net dari snapshot; cut = omzet - net agar keduanya selalu konsisten.
const netOf = (tx: ReportTx) => tx.net_amount ?? tx.total_amount - (tx.platform_cut_amount ?? 0);

export function aggregateOnline<T extends ReportTx>(txs: T[], hppOf: (item: T["items"][number]) => number): ChannelsDTO {
  const hppOfTx = (tx: T) => tx.items.reduce((s, i) => s + hppOf(i) * (i.quantity || 0), 0);
  const out: ChannelsDTO = {
    offline: { orders: 0, cups: 0, revenue: 0 },
    online: { orders: 0, cups: 0, gross: 0, promoDiscount: 0, revenue: 0, cut: 0, net: 0, packagingCost: 0 },
    platforms: [],
    wasteOnline: { orders: 0, hpp: 0, packagingCost: 0 },
  };
  const byCode = new Map<string, PlatformRow>();

  for (const tx of txs) {
    const pack = tx.packaging_cost || 0;
    if (isCancelled(tx)) {
      out.wasteOnline.orders++;
      out.wasteOnline.hpp += hppOfTx(tx);
      out.wasteOnline.packagingCost += pack;
      continue;
    }
    const cups = cupsOf(tx);
    if (!isOnline(tx)) {
      out.offline.orders++;
      out.offline.cups += cups;
      out.offline.revenue += tx.total_amount;
      continue;
    }
    const net = netOf(tx);
    const cut = tx.total_amount - net;
    const o = out.online;
    o.orders++;
    o.cups += cups;
    o.gross += tx.gross_amount ?? tx.total_amount;
    o.promoDiscount += tx.promo_discount || 0;
    o.revenue += tx.total_amount;
    o.cut += cut;
    o.net += net;
    o.packagingCost += pack;

    const code = tx.platform_code || "lainnya";
    let p = byCode.get(code);
    if (!p) byCode.set(code, (p = { code, name: tx.platform_name || code, orders: 0, cups: 0, revenue: 0, net: 0, cut: 0, avgOrder: 0, hpp: 0, packagingCost: 0 }));
    p.orders++;
    p.cups += cups;
    p.revenue += tx.total_amount;
    p.net += net;
    p.cut += cut;
    p.hpp += hppOfTx(tx);
    p.packagingCost += pack;
  }

  out.platforms = [...byCode.values()]
    .map((p) => ({ ...p, avgOrder: Math.round(p.revenue / p.orders) }))
    .sort((a, b) => b.net - a.net);
  return out;
}

// Biaya online per hari (potongan platform + waste batal) untuk outflow timeline.
export function onlineCostByDay<T extends ReportTx>(txs: T[], hppOf: (item: T["items"][number]) => number, dayOf: (tx: T) => string): Map<string, number> {
  const m = new Map<string, number>();
  for (const tx of txs) {
    const v = isCancelled(tx)
      ? (tx.packaging_cost || 0) + tx.items.reduce((s, i) => s + hppOf(i) * (i.quantity || 0), 0)
      : isOnline(tx) ? tx.total_amount - netOf(tx) : 0;
    if (v) m.set(dayOf(tx), (m.get(dayOf(tx)) || 0) + v);
  }
  return m;
}
