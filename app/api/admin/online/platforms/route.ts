import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPlatformDTO } from "@/lib/online/config";
import { validatePlatform } from "@/lib/online/validate";

export const dynamic = "force-dynamic";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET() {
  try {
    const platforms = await prisma.platform.findMany({ orderBy: [{ sort_order: "asc" }, { name: "asc" }] });
    return NextResponse.json({ platforms: platforms.map(toPlatformDTO) });
  } catch (e) {
    console.error("platforms GET", e);
    return bad("Gagal mengambil platform", 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, id } = body;

    if (action === "create" || action === "update") {
      const v = validatePlatform(body, action === "create");
      if (!v.ok) return bad(v.error);
      const { code, ...rest } = v.value;
      const data = { name: rest.name, cut_percent: rest.cutPercent, cut_fixed: rest.cutFixed, logo_url: rest.logoUrl, sort_order: rest.sortOrder };
      if (action === "create") {
        if (await prisma.platform.findUnique({ where: { code } })) return bad(`Kode '${code}' sudah dipakai`);
        const created = await prisma.platform.create({ data: { code, ...data } });
        return NextResponse.json({ platform: toPlatformDTO(created) });
      }
      if (!id) return bad("ID platform wajib");
      // code tidak bisa diubah: dipakai sebagai snapshot di transaksi.
      const updated = await prisma.platform.update({ where: { id }, data });
      return NextResponse.json({ platform: toPlatformDTO(updated) });
    }

    if (action === "toggle") {
      if (!id || typeof body.isActive !== "boolean") return bad("id dan isActive wajib");
      const updated = await prisma.platform.update({ where: { id }, data: { is_active: body.isActive } });
      return NextResponse.json({ platform: toPlatformDTO(updated) });
    }

    return bad("Action tidak dikenal");
  } catch (e) {
    console.error("platforms POST", e);
    return bad("Gagal menyimpan platform", 500);
  }
}
