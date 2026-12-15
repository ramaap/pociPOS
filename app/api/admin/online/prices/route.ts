import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPlatformDTO } from "@/lib/online/config";
import { validatePriceItems } from "@/lib/online/validate";
import type { OnlinePriceMap } from "@/lib/online/types";

export const dynamic = "force-dynamic";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET() {
  try {
    const [products, platforms, rows] = await Promise.all([
      prisma.product.findMany({ where: { active_status: true }, select: { id: true, name: true, price: true, category: true }, orderBy: { name: "asc" } }),
      prisma.platform.findMany({ where: { is_active: true }, orderBy: [{ sort_order: "asc" }, { name: "asc" }] }),
      prisma.productPlatformPrice.findMany({ where: { is_active: true } }),
    ]);
    const prices: OnlinePriceMap = {};
    for (const r of rows) (prices[r.platform_id] ??= {})[r.product_id] = r.price;
    return NextResponse.json({ prices, products, platforms: platforms.map(toPlatformDTO) });
  } catch (e) {
    console.error("prices GET", e);
    return bad("Gagal mengambil harga online", 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.action === "upsert_many") {
      const v = validatePriceItems(body.items);
      if (!v.ok) return bad(v.error);
      await prisma.$transaction(
        v.value.map((i) =>
          prisma.productPlatformPrice.upsert({
            where: { product_id_platform_id: { product_id: i.productId, platform_id: i.platformId } },
            create: { product_id: i.productId, platform_id: i.platformId, price: i.price, is_active: true },
            update: { price: i.price, is_active: true },
          })
        )
      );
      return NextResponse.json({ ok: true });
    }
    if (body.action === "clear") {
      if (!body.productId || !body.platformId) return bad("productId dan platformId wajib");
      await prisma.productPlatformPrice.updateMany({ where: { product_id: body.productId, platform_id: body.platformId }, data: { is_active: false } });
      return NextResponse.json({ ok: true });
    }
    return bad("Action tidak dikenal");
  } catch (e) {
    console.error("prices POST", e);
    return bad("Gagal menyimpan harga online", 500);
  }
}
