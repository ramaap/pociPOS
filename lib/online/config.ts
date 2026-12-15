import type { PrismaClient } from "@prisma/client";
import type { OnlineConfig } from "./types";

// Hanya data aktif. Dipakai /api/products dan checkout (O3).
export async function getOnlineConfig(prisma: PrismaClient): Promise<OnlineConfig> {
  const [platforms, prices, promos, packaging] = await Promise.all([
    prisma.platform.findMany({ where: { is_active: true }, orderBy: [{ sort_order: "asc" }, { name: "asc" }] }),
    prisma.productPlatformPrice.findMany({ where: { is_active: true } }),
    prisma.onlinePromo.findMany({ where: { is_active: true } }),
    prisma.onlinePackaging.findMany({ where: { is_active: true }, include: { raw_material: true } }),
  ]);
  const activeIds = new Set(platforms.map((p) => p.id));
  const priceMap: OnlineConfig["prices"] = {};
  for (const p of prices) if (activeIds.has(p.platform_id)) (priceMap[p.platform_id] ??= {})[p.product_id] = p.price;
  return {
    platforms: platforms.map(toPlatformDTO),
    prices: priceMap,
    promos: promos.map(toPromoDTO),
    packaging: packaging.map(toPackagingDTO),
  };
}

type P = Awaited<ReturnType<PrismaClient["platform"]["findMany"]>>[number];
export const toPlatformDTO = (p: P) => ({ id: p.id, code: p.code, name: p.name, cutPercent: p.cut_percent, cutFixed: p.cut_fixed, logoUrl: p.logo_url, isActive: p.is_active, sortOrder: p.sort_order });

type Pr = Awaited<ReturnType<PrismaClient["onlinePromo"]["findMany"]>>[number];
export const toPromoDTO = (p: Pr): OnlineConfig["promos"][number] => ({ id: p.id, name: p.name, platformId: p.platform_id, productId: p.product_id, discountType: p.discount_type as "percent" | "amount", discountValue: p.discount_value, minQty: p.min_qty, startAt: p.start_at?.toISOString() ?? null, endAt: p.end_at?.toISOString() ?? null, isActive: p.is_active });

type Pk = Awaited<ReturnType<PrismaClient["onlinePackaging"]["findMany"]>>[number] & { raw_material: { name: string; unit: string } };
export const toPackagingDTO = (p: Pk): OnlineConfig["packaging"][number] => ({ id: p.id, rawMaterialId: p.raw_material_id, rawMaterialName: p.raw_material.name, unit: p.raw_material.unit, platformId: p.platform_id, quantity: p.quantity, per: p.per as "order" | "cup", unitCost: p.unit_cost, isActive: p.is_active });
