import type { OnlineOrderPayload, OnlinePricingResult, PlatformDTO, SugarLevel } from "@/lib/online/types";
import type { ReceiptData } from "@/lib/escpos-printer";

interface Input {
  pricing: OnlinePricingResult;
  platform: PlatformDTO;
  orderId: string;
  allowDuplicate?: boolean;
  formatName: (n: string) => string;
}

// Pecah baris per level gula (aturan sama dengan getExpandedCartItems), harga = harga online setelah promo.
export function buildOnlineCheckout({ pricing, platform, orderId, allowDuplicate, formatName }: Input) {
  const rows = pricing.lines.flatMap((l) => {
    const sb = l.sugarBreakdown;
    const parts: [SugarLevel, number][] =
      l.productName.includes("Topping") || !sb
        ? [[l.sugarLevel, l.quantity]]
        : ([["normal", sb.normal], ["less", sb.less], ["tawar", sb.tawar]] as [SugarLevel, number][]).filter(([, q]) => q > 0);
    return parts.map(([sugar, quantity]) => {
      const label = l.productName.includes("Topping") ? "" : sugar === "tawar" ? " (Tawar)" : sugar === "less" ? " (Less Sugar)" : "";
      return { l, sugar, quantity, name: `${formatName(l.productName)}${label}`, notes: l.notes?.trim() || undefined };
    });
  });
  const payload: OnlineOrderPayload = {
    platformId: platform.id, platformCode: platform.code, platformName: platform.name,
    orderId, gross: pricing.gross, promoDiscount: pricing.promoDiscount, allowDuplicate,
  };
  return {
    payload,
    total: pricing.total,
    cups: rows.reduce((s, r) => s + r.quantity, 0),
    payloadItems: rows.map((r) => ({
      productId: r.l.productId, quantity: r.quantity, sugarLevel: r.sugar, notes: r.notes,
      unitPrice: r.l.unitPrice, listPrice: r.l.listPrice, onlinePromoId: r.l.promoId ?? undefined,
      isPromoFree: false, isPromoVoucher: false,
    })),
    offlineItems: rows.map((r) => ({
      productId: r.l.productId, productName: r.name, quantity: r.quantity, price: r.l.unitPrice, sugarLevel: r.sugar, notes: r.notes,
      listPrice: r.l.listPrice, onlinePromoId: r.l.promoId ?? undefined,
    })),
    receiptItems: rows.map((r) => ({ name: r.name, quantity: r.quantity, price: r.l.unitPrice, subtotal: r.quantity * r.l.unitPrice, notes: r.notes })),
    receiptOnline: { platformCode: platform.code, platformName: platform.name, orderId, logoUrl: platform.logoUrl } as NonNullable<ReceiptData["online"]>,
  };
}
