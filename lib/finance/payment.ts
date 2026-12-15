import type { PrismaClient } from "@prisma/client";
import { ACTIVE_TX } from "@/lib/sales/tx-filters";

export const CASH_METHODS = ["Cash", "cash", "tunai", "Tunai"];
export const isCash = (pm: string | null | undefined) => !!pm && CASH_METHODS.includes(pm);
// Online digabung ke sisi QRIS/bank sementara (keputusan 18).
export const isQrisSide = (pm: string | null | undefined) => pm === "QRIS" || pm === "Online";
// Uang masuk bank: Online = net_amount (setelah potongan), lainnya total_amount.
export const bankAmountOf = (tx: { payment_method: string | null; total_amount: number; net_amount?: number | null }) =>
  tx.payment_method === "Online" ? (tx.net_amount ?? tx.total_amount) : tx.total_amount;

// Total uang masuk bank sepanjang waktu (QRIS + Online net), transaksi aktif saja.
export async function sumBankReceipts(db: PrismaClient): Promise<number> {
  const [q, o] = await Promise.all([
    db.transaction.aggregate({ where: { payment_method: "QRIS", ...ACTIVE_TX }, _sum: { total_amount: true } }),
    db.transaction.aggregate({ where: { payment_method: "Online", ...ACTIVE_TX }, _sum: { net_amount: true } }),
  ]);
  return (q._sum.total_amount || 0) + (o._sum.net_amount || 0);
}
