import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// POST /api/tea-brew
// Mencatat seduhan biang teh (Jasmine / Vanilla) dan memotong stok Teh Jumbo di kedai
// Resep standar: 4 sachet Teh Jumbo -> 8.000 ml (1 sachet = 2.000 ml)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { outletId, teaType, brewMl, setMl, notes } = body;

    if (!outletId) {
      return NextResponse.json({ error: "Outlet ID wajib disertakan" }, { status: 400 });
    }

    const outlet = await prisma.outlet.findFirst({
      where: {
        OR: [{ id: outletId }, { code: outletId }],
      },
    });

    if (!outlet) {
      return NextResponse.json({ error: "Outlet tidak ditemukan" }, { status: 404 });
    }

    if (typeof setMl === "number") {
      return NextResponse.json({
        success: true,
        outletId: outlet.id,
        brewMl: Math.max(0, Math.round(setMl)),
        sachetsDeducted: 0,
        message: `Volume biang teh dikalibrasi menjadi ${Math.max(0, Math.round(setMl)).toLocaleString("id-ID")} ml.`,
      });
    }

    if (typeof brewMl !== "number" || brewMl <= 0) {
      return NextResponse.json({ error: "Volume seduhan (brewMl > 0) wajib disertakan" }, { status: 400 });
    }

    const normalizedType = String(teaType || "jasmine").toLowerCase().includes("vanilla")
      ? "vanilla"
      : "jasmine";
    const targetName = normalizedType === "vanilla" ? "Teh Vanilla Jumbo" : "Teh Jasmine Jumbo";

    const teaMat = await prisma.rawMaterial.findFirst({
      where: {
        name: {
          contains: targetName,
        },
      },
    });

    if (!teaMat) {
      return NextResponse.json({ error: `Bahan baku ${targetName} tidak ditemukan` }, { status: 404 });
    }

    // 4 sachet = 8.000 ml -> 1 sachet = 2.000 ml
    const sachetsDeducted = Number((brewMl / 2000).toFixed(2));

    const existingStock = await prisma.boothStock.findUnique({
      where: {
        outlet_id_raw_material_id: {
          outlet_id: outlet.id,
          raw_material_id: teaMat.id,
        },
      },
    });

    const currentSachets = existingStock?.current_stock || 0;
    const newSachets = Number(Math.max(0, currentSachets - sachetsDeducted).toFixed(2));

    await prisma.boothStock.upsert({
      where: {
        outlet_id_raw_material_id: {
          outlet_id: outlet.id,
          raw_material_id: teaMat.id,
        },
      },
      update: { current_stock: newSachets },
      create: {
        outlet_id: outlet.id,
        raw_material_id: teaMat.id,
        current_stock: newSachets,
      },
    });

    // Tambah stok Larutan Premix Jasmine / Vanilla di BoothStock kedai (+brewMl ml)
    const premixTargetName = normalizedType === "vanilla" ? "Larutan Premix Vanilla" : "Larutan Premix Jasmine";
    const premixMat = await prisma.rawMaterial.findFirst({
      where: { name: premixTargetName },
    });
    if (premixMat) {
      await prisma.boothStock.upsert({
        where: {
          outlet_id_raw_material_id: {
            outlet_id: outlet.id,
            raw_material_id: premixMat.id,
          },
        },
        update: { current_stock: { increment: brewMl } },
        create: {
          outlet_id: outlet.id,
          raw_material_id: premixMat.id,
          current_stock: brewMl,
        },
      });
    }

    await prisma.stockTransferLog.create({
      data: {
        raw_material_id: teaMat.id,
        from_location: outlet.id,
        to_location: outlet.id,
        quantity: sachetsDeducted,
        type: "tea_brew",
        notes:
          notes ||
          `Seduh biang teh +${brewMl.toLocaleString("id-ID")} ml di kedai (potong ${sachetsDeducted} sachet ${teaMat.name})`,
      },
    });

    return NextResponse.json({
      success: true,
      outletId: outlet.id,
      teaType: normalizedType,
      rawMaterialId: teaMat.id,
      rawMaterialName: teaMat.name,
      brewMl,
      sachetsDeducted,
      remainingSachets: newSachets,
      message: `Seduh +${brewMl.toLocaleString("id-ID")} ml selesai (potong -${sachetsDeducted} sachet ${teaMat.name}, sisa: ${newSachets} sachet)`,
    });
  } catch (error: any) {
    console.error("Gagal mencatat seduhan teh:", error);
    return NextResponse.json({ error: error?.message || "Gagal mencatat seduhan teh" }, { status: 500 });
  }
}
