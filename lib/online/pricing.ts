import type { OnlineCartLine, OnlinePricedLine, OnlinePricingResult, OnlinePromoDTO, OnlinePriceMap, PlatformDTO } from "./types";

export const computePlatformCut = (total: number, cutPercent: number, cutFixed: number) =>
  total <= 0 ? 0 : Math.round((total * cutPercent) / 100 + cutFixed);

const promoDiscountPerUnit = (p: OnlinePromoDTO, listPrice: number) =>
  Math.min(listPrice, p.discountType === "percent" ? Math.round((listPrice * p.discountValue) / 100) : p.discountValue);

const promoApplies = (p: OnlinePromoDTO, platformId: string, productId: string, qty: number, now: number) =>
  p.isActive &&
  (!p.platformId || p.platformId === platformId) &&
  (!p.productId || p.productId === productId) &&
  qty >= p.minQty &&
  (!p.startAt || Date.parse(p.startAt) <= now) &&
  (!p.endAt || Date.parse(p.endAt) >= now);

// Satu promo terbaik per baris (tidak bertumpuk). Promo kedai (gratis/voucher/tebus) dibuang.
export function priceOnlineCart(
  cart: OnlineCartLine[],
  platform: PlatformDTO,
  prices: OnlinePriceMap,
  promos: OnlinePromoDTO[],
  now: number = Date.now()
): OnlinePricingResult {
  const lines: OnlinePricedLine[] = [];
  const missing = new Set<string>();
  const dropped: string[] = [];
  let gross = 0;
  let promoDiscount = 0;
  for (const c of cart) {
    if (c.isPromoFree || c.isPromoVoucher || c.isRedeemedVoucher) { dropped.push(c.cartItemId); continue; }
    const listPrice = prices[platform.id]?.[c.productId];
    if (!listPrice || listPrice <= 0) { missing.add(c.productId); continue; }
    let best: { id: string; disc: number } | null = null;
    for (const p of promos) {
      if (!promoApplies(p, platform.id, c.productId, c.quantity, now)) continue;
      const disc = promoDiscountPerUnit(p, listPrice);
      if (disc > 0 && (!best || disc > best.disc)) best = { id: p.id, disc };
    }
    const unitPrice = Math.max(0, listPrice - (best?.disc ?? 0));
    lines.push({ cartItemId: c.cartItemId, productId: c.productId, productName: c.productName, quantity: c.quantity, sugarLevel: c.sugarLevel, sugarBreakdown: c.sugarBreakdown, notes: c.notes, listPrice, unitPrice, promoId: best?.id ?? null });
    gross += listPrice * c.quantity;
    promoDiscount += (listPrice - unitPrice) * c.quantity;
  }
  const total = gross - promoDiscount;
  const cutAmount = computePlatformCut(total, platform.cutPercent, platform.cutFixed);
  return { lines, missingPriceProductIds: [...missing], droppedPromoItemIds: dropped, gross, promoDiscount, total, cutAmount, net: total - cutAmount };
}
