// Tutup shift per platform + aturan batal online. Murni, tanpa DB.
export interface OnlineCount { actual: number; system: number; diff: number }

// actual dari klien (kode -> angka); system dihitung server. Hanya kode di system yang disimpan.
export function buildOnlineCounts(
  actual: unknown,
  system: Record<string, number>,
): { ok: true; counts: Record<string, OnlineCount> } | { ok: false; error: string } {
  const a = actual && typeof actual === "object" ? (actual as Record<string, unknown>) : {};
  const counts: Record<string, OnlineCount> = {};
  for (const [code, sys] of Object.entries(system)) {
    const v = a[code];
    if (v === undefined) continue;
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0) return { ok: false, error: `Jumlah order ${code} harus bilangan bulat 0 atau lebih.` };
    counts[code] = { actual: v, system: sys, diff: v - sys };
  }
  return { ok: true, counts };
}

export function summarizeOnlineCounts(counts: Record<string, OnlineCount>, names: Record<string, string>): string {
  const parts = Object.entries(counts).map(([code, c]) => `${names[code] || code} ${c.actual}/${c.system} (${c.diff > 0 ? "+" : ""}${c.diff})`);
  return parts.length ? `[Online] ${parts.join(", ")}` : "";
}

export type CancelDecision = { action: "cancel" } | { action: "already" } | { action: "reject"; status: number; error: string };
export function decideCancel(tx: { payment_method: string; status: string } | null, reason: unknown): CancelDecision {
  if (!tx) return { action: "reject", status: 404, error: "Transaksi tidak ditemukan" };
  if (tx.payment_method !== "Online") return { action: "reject", status: 400, error: "Hanya pesanan Online yang bisa dibatalkan" };
  if (tx.status === "cancelled") return { action: "already" };
  if (tx.status !== "completed") return { action: "reject", status: 400, error: "Status transaksi tidak bisa dibatalkan" };
  if (typeof reason !== "string" || !reason.trim()) return { action: "reject", status: 400, error: "Alasan wajib diisi" };
  return { action: "cancel" };
}
