import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPackagingDTO, toPlatformDTO } from "@/lib/online/config";
import { validatePackaging } from "@/lib/online/validate";

export const dynamic = "force-dynamic";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const include = { raw_material: true } as const;

export async function GET() {
  try {
    const [rows, rawMaterials, platforms] = await Promise.all([
      prisma.onlinePackaging.findMany({ include, orderBy: { createdAt: "desc" } }),
      prisma.rawMaterial.findMany({ select: { id: true, name: true, unit: true }, orderBy: { name: "asc" } }),
      prisma.platform.findMany({ orderBy: [{ sort_order: "asc" }, { name: "asc" }] }),
    ]);
    return NextResponse.json({ packaging: rows.map(toPackagingDTO), rawMaterials, platforms: platforms.map(toPlatformDTO) });
  } catch (e) {
    console.error("packaging GET", e);
    return bad("Gagal mengambil kemasan online", 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, id } = body;
    if (action === "create" || action === "update") {
      const v = validatePackaging(body);
      if (!v.ok) return bad(v.error);
      const data = { raw_material_id: v.value.rawMaterialId, platform_id: v.value.platformId, quantity: v.value.quantity, per: v.value.per, unit_cost: v.value.unitCost };
      if (action === "create") return NextResponse.json({ packaging: toPackagingDTO(await prisma.onlinePackaging.create({ data, include })) });
      if (!id) return bad("ID kemasan wajib");
      return NextResponse.json({ packaging: toPackagingDTO(await prisma.onlinePackaging.update({ where: { id }, data, include })) });
    }
    if (action === "toggle") {
      if (!id || typeof body.isActive !== "boolean") return bad("id dan isActive wajib");
      return NextResponse.json({ packaging: toPackagingDTO(await prisma.onlinePackaging.update({ where: { id }, data: { is_active: body.isActive }, include })) });
    }
    if (action === "delete") {
      if (!id) return bad("ID kemasan wajib");
      await prisma.onlinePackaging.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }
    return bad("Action tidak dikenal");
  } catch (e) {
    console.error("packaging POST", e);
    return bad("Gagal menyimpan kemasan online", 500);
  }
}
