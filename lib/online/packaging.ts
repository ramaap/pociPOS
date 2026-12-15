import type { OnlinePackagingDTO } from "./types";

// Cup = non-topping (aturan sama dengan checkout route).
export function computePackagingUsage(
  lines: { productName: string; quantity: number }[],
  rules: OnlinePackagingDTO[],
  platformId: string
): { deductions: { rawMaterialId: string; name: string; unit: string; quantity: number }[]; cost: number } {
  const cups = lines.reduce((s, l) => (l.productName.toLowerCase().includes("topping") ? s : s + l.quantity), 0);
  const map = new Map<string, { rawMaterialId: string; name: string; unit: string; quantity: number }>();
  let cost = 0;
  if (lines.length === 0) return { deductions: [], cost };
  for (const r of rules) {
    if (!r.isActive || (r.platformId && r.platformId !== platformId)) continue;
    const qty = r.per === "cup" ? r.quantity * cups : r.quantity;
    if (qty <= 0) continue;
    cost += qty * r.unitCost;
    const e = map.get(r.rawMaterialId);
    if (e) e.quantity += qty;
    else map.set(r.rawMaterialId, { rawMaterialId: r.rawMaterialId, name: r.rawMaterialName, unit: r.unit, quantity: qty });
  }
  return { deductions: [...map.values()], cost };
}
