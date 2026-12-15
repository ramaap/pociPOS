import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPlatformDTO, toPromoDTO } from "@/lib/online/config";
import { validatePromo } from "@/lib/online/validate";

export const dynamic = "force-dynamic";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const toData = (v: ReturnType<typeof validatePromo> & { ok: true }) => ({
  name: v.value.name, platform_id: v.value.platformId, product_id: v.value.productId,
  discount_type: v.value.discountType, discount_value: v.value.discountValue, min_qty: v.value.minQty,
  start_at: v.value.startAt, end_at: v.value.endAt, notes: v.value.notes,
});

export async function GET() {
  try {
    const [promos, platforms, products] = await Promise.all([
      prisma.onlinePromo.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.platform.findMany({ orderBy: [{ sort_order: "asc" }, { name: "asc" }] }),
      prisma.product.findMany({ where: { active_status: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    ]);
    return NextResponse.json({ promos: promos.map(toPromoDTO), platforms: platforms.map(toPlatformDTO), products });
  } catch (e) {
    console.error("promos GET", e);
    return bad("Gagal mengambil promo online", 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, id } = body;
    if (action === "create" || action === "update") {
      const v = validatePromo(body);
      if (!v.ok) return bad(v.error);
      if (action === "create") return NextResponse.json({ promo: toPromoDTO(await prisma.onlinePromo.create({ data: toData(v) })) });
      if (!id) return bad("ID promo wajib");
      return NextResponse.json({ promo: toPromoDTO(await prisma.onlinePromo.update({ where: { id }, data: toData(v) })) });
    }
    if (action === "toggle") {
      if (!id || typeof body.isActive !== "boolean") return bad("id dan isActive wajib");
      return NextResponse.json({ promo: toPromoDTO(await prisma.onlinePromo.update({ where: { id }, data: { is_active: body.isActive } })) });
    }
    if (action === "delete") {
      if (!id) return bad("ID promo wajib");
      await prisma.onlinePromo.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }
    return bad("Action tidak dikenal");
  } catch (e) {
    console.error("promos POST", e);
    return bad("Gagal menyimpan promo online", 500);
  }
}
