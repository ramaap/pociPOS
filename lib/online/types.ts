export type PaymentMethod = "QRIS" | "Cash" | "Online";
export interface PlatformDTO { id: string; code: string; name: string; cutPercent: number; cutFixed: number; logoUrl: string | null; isActive: boolean; sortOrder: number; }
export type OnlinePriceMap = Record<string /*platformId*/, Record<string /*productId*/, number>>;
export interface OnlinePromoDTO { id: string; name: string; platformId: string | null; productId: string | null; discountType: "percent" | "amount"; discountValue: number; minQty: number; startAt: string | null; endAt: string | null; isActive: boolean; }
export interface OnlinePackagingDTO { id: string; rawMaterialId: string; rawMaterialName: string; unit: string; platformId: string | null; quantity: number; per: "order" | "cup"; unitCost: number; isActive: boolean; }
export interface OnlineConfig { platforms: PlatformDTO[]; prices: OnlinePriceMap; promos: OnlinePromoDTO[]; packaging: OnlinePackagingDTO[]; }
export type SugarLevel = "normal" | "less" | "tawar";
// Satu baris keranjang (belum dipecah per gula). basePrice = harga offline, hanya info.
export interface OnlineCartLine { cartItemId: string; productId: string; productName: string; quantity: number; sugarLevel: SugarLevel; sugarBreakdown?: { normal: number; less: number; tawar: number }; notes?: string; isPromoFree?: boolean; isPromoVoucher?: boolean; isRedeemedVoucher?: boolean; }
export interface OnlinePricedLine { cartItemId: string; productId: string; productName: string; quantity: number; sugarLevel: SugarLevel; sugarBreakdown?: { normal: number; less: number; tawar: number }; notes?: string; listPrice: number; unitPrice: number; promoId: string | null; }
export interface OnlinePricingResult { lines: OnlinePricedLine[]; missingPriceProductIds: string[]; droppedPromoItemIds: string[]; gross: number; promoDiscount: number; total: number; cutAmount: number; net: number; }
export interface OnlineOrderPayload { platformId: string; platformCode: string; platformName: string; orderId: string; gross: number; promoDiscount: number; allowDuplicate?: boolean; }
