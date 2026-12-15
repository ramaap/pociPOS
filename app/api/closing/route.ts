import { NextResponse } from "next/server";
import { CASH_METHODS } from "@/lib/finance/payment";
import { prisma } from "@/lib/prisma";
import { ACTIVE_TX } from "@/lib/sales/tx-filters";
import { mutateCentralCash } from "@/lib/centralCash";
import { buildOnlineCounts, summarizeOnlineCounts } from "@/lib/online/closing";

// Order Online non-batal sejak shift mulai, per platform. Platform aktif tanpa order = 0.
async function onlineSystemCounts(outletId: string) {
  const outlet = await prisma.outlet.findUnique({ where: { id: outletId } });
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const since = outlet?.last_opened_at ? new Date(outlet.last_opened_at) : todayStart;
  const [platforms, grouped] = await Promise.all([
    prisma.platform.findMany({ orderBy: [{ sort_order: "asc" }, { name: "asc" }] }),
    prisma.transaction.groupBy({
      by: ["platform_code"],
      where: { ...ACTIVE_TX, outlet_id: outletId, payment_method: "Online", created_at: { gte: since }, platform_code: { not: null } },
      _count: { _all: true },
    }),
  ]);
  const count = new Map(grouped.map((g) => [g.platform_code as string, g._count._all]));
  return platforms
    .filter((p) => p.is_active || (count.get(p.code) ?? 0) > 0)
    .map((p) => ({ code: p.code, name: p.name, system: count.get(p.code) ?? 0 }));
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    if (url.searchParams.get("online") === "1") {
      const outletId = url.searchParams.get("outletId");
      if (!outletId) return NextResponse.json({ error: "outletId wajib" }, { status: 400 });
      return NextResponse.json({ onlineCounts: await onlineSystemCounts(outletId) });
    }
    const outlets = await prisma.outlet.findMany({
      where: { active_status: true },
      orderBy: { code: "asc" },
    });
    return NextResponse.json({ outlets });
  } catch (error) {
    return NextResponse.json({ error: "Gagal mengambil daftar outlet" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      outlet_id,
      actual_cup_reg,
      actual_cup_jumbo,
      actual_liquid_ml,
      actual_jasmine_ml,
      actual_vanilla_ml,
      actual_jasmine_sachet,
      actual_vanilla_sachet,
      actual_sugar_ml = 0,
      actual_cash = 0,
      notes = "",
      online_counts,
    } = body;

    const resolvedLiquidMl =
      typeof actual_liquid_ml === "number"
        ? actual_liquid_ml
        : (typeof actual_jasmine_ml === "number" ? actual_jasmine_ml : 0) +
          (typeof actual_vanilla_ml === "number" ? actual_vanilla_ml : 0);

    if (!outlet_id) {
      return NextResponse.json({ error: "Outlet ID wajib dipilih." }, { status: 400 });
    }

    if (
      typeof actual_cup_reg !== "number" ||
      typeof actual_cup_jumbo !== "number" ||
      resolvedLiquidMl < 0 ||
      actual_cup_reg < 0 ||
      actual_cup_jumbo < 0 ||
      (typeof actual_sugar_ml === "number" && actual_sugar_ml < 0) ||
      (typeof actual_cash === "number" && actual_cash < 0)
    ) {
      return NextResponse.json(
        { error: "Isian hitungan fisik tidak valid. Harus berupa angka 0 atau lebih." },
        { status: 400 }
      );
    }

    const sugarMl = typeof actual_sugar_ml === "number" ? actual_sugar_ml : 0;
    const cashActualNum = typeof actual_cash === "number" ? actual_cash : parseFloat(actual_cash) || 0;

    // 1. Ambil Stok Bahan Baku Aktual Sistem untuk Kedai Ini
    const boothStocks = await prisma.boothStock.findMany({
      where: {
        outlet_id,
        raw_material: {
          name: { in: ["Cup Reguler", "Cup Jumbo", "Liquid Tea Premix", "Kantong Teh", "Teh Jasmine Jumbo", "Gula Cair"] },
        },
      },
      include: { raw_material: true },
    });

    const cupRegStock = boothStocks.find((s) => s.raw_material.name === "Cup Reguler");
    const cupJumboStock = boothStocks.find((s) => s.raw_material.name === "Cup Jumbo");
    const liquidStock = boothStocks.find((s) => s.raw_material.name === "Kantong Teh" || s.raw_material.name === "Teh Jasmine Jumbo" || s.raw_material.name === "Liquid Tea Premix");
    const sugarStock = boothStocks.find((s) => s.raw_material.name === "Gula Cair" || s.raw_material.name.toLowerCase().includes("gula cair"));

    const systemExpectedCupReg = cupRegStock ? Math.round(cupRegStock.current_stock) : 0;
    const systemExpectedCupJumbo = cupJumboStock ? Math.round(cupJumboStock.current_stock) : 0;
    const systemExpectedLiquid = liquidStock ? liquidStock.current_stock : 0;
    const systemExpectedSugar = sugarStock ? sugarStock.current_stock : 0;

    // 2. Ambil Data Keuangan Shift untuk Validasi Ekspektasi Kas di Laci
    const targetOutlet = await prisma.outlet.findUnique({ where: { id: outlet_id } });
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const shiftStartTime = targetOutlet?.last_opened_at ? new Date(targetOutlet.last_opened_at) : todayStart;

    const cashTransactions = await prisma.transaction.findMany({
      where: {
        ...ACTIVE_TX,
        outlet_id,
        created_at: { gte: shiftStartTime },
        payment_method: { in: CASH_METHODS },
      },
      select: { total_amount: true },
    });
    const totalCashSales = cashTransactions.reduce((acc, curr) => acc + (curr.total_amount || 0), 0);

    const expenses = await prisma.expense.findMany({
      where: {
        outlet_id,
        date: { gte: shiftStartTime },
      },
      select: { amount: true, category: true },
    });
    const totalExpenses = expenses
      .filter((curr) => !curr.category?.startsWith("[BANK]"))
      .reduce((acc, curr) => acc + (curr.amount || 0), 0);

    const initialCash = targetOutlet?.initial_cash || 0;
    const systemExpectedCash = initialCash + totalCashSales - totalExpenses;
    const discrepancyCash = cashActualNum - systemExpectedCash;

    // 3. Ambil Harga Retail untuk Perhitungan Denda Kehilangan Cup
    const regProduct = await prisma.product.findFirst({
      where: { name: { contains: "Reguler" } },
      orderBy: { price: "asc" },
    });
    const jumboProduct = await prisma.product.findFirst({
      where: { name: { contains: "Jumbo" } },
      orderBy: { price: "asc" },
    });

    const regRetailPrice = regProduct ? regProduct.price : 5000;
    const jumboRetailPrice = jumboProduct ? jumboProduct.price : 7000;

    // 4. Hitung Selisih (Fisik - Sistem)
    const discrepancyCupReg = actual_cup_reg - systemExpectedCupReg;
    const discrepancyCupJumbo = actual_cup_jumbo - systemExpectedCupJumbo;
    const totalDiscrepancyCup = discrepancyCupReg + discrepancyCupJumbo;
    const discrepancyLiquid = resolvedLiquidMl - systemExpectedLiquid;
    const discrepancySugar = sugarMl - systemExpectedSugar;

    // 5. Logika Flagging & Denda
    const missingRegCups = discrepancyCupReg < 0 ? Math.abs(discrepancyCupReg) : 0;
    const missingJumboCups = discrepancyCupJumbo < 0 ? Math.abs(discrepancyCupJumbo) : 0;
    const isTheftFlag = missingRegCups > 0 || missingJumboCups > 0 || discrepancyCash < 0;

    const liquidDeficit = systemExpectedLiquid - resolvedLiquidMl;
    const isWasteFlag =
      systemExpectedLiquid > 0 &&
      liquidDeficit > 0 &&
      liquidDeficit / systemExpectedLiquid > 0.02;

    const cupShortageDebt =
      missingRegCups * regRetailPrice + missingJumboCups * jumboRetailPrice;
    const cashShortageDebt = discrepancyCash < 0 ? Math.abs(discrepancyCash) : 0;
    const employeeDebt = cupShortageDebt + cashShortageDebt;

    const extraClosingBreakdown =
      typeof actual_jasmine_ml === "number" ||
      typeof actual_vanilla_ml === "number" ||
      typeof actual_jasmine_sachet === "number" ||
      typeof actual_vanilla_sachet === "number"
        ? `[Stok Penutupan] Biang Jasmine: ${actual_jasmine_ml ?? 0} ml, Biang Vanilla: ${actual_vanilla_ml ?? 0} ml | Sachet Jasmine Jumbo: ${actual_jasmine_sachet ?? 0}, Sachet Vanilla Jumbo: ${actual_vanilla_sachet ?? 0}`
        : "";
    // system dihitung ulang di server; selisih online tidak mengubah theft_flag/denda.
    const onlineRows = await onlineSystemCounts(outlet_id);
    const onlineResult = buildOnlineCounts(online_counts, Object.fromEntries(onlineRows.map((r) => [r.code, r.system])));
    if (!onlineResult.ok) return NextResponse.json({ error: onlineResult.error }, { status: 400 });
    const onlineCounts = onlineResult.counts;
    const onlineSummary = summarizeOnlineCounts(onlineCounts, Object.fromEntries(onlineRows.map((r) => [r.code, r.name])));
    const mergedNotes = [notes, extraClosingBreakdown, onlineSummary].filter(Boolean).join(" | ") || null;

    // 6. Simpan Catatan Shift Closing Spesifik Outlet
    const closingRecord = await prisma.shiftClosing.create({
      data: {
        outlet_id,
        actual_cup_reg: Math.round(actual_cup_reg),
        actual_cup_jumbo: Math.round(actual_cup_jumbo),
        actual_liquid_ml: resolvedLiquidMl,
        actual_sugar_ml: sugarMl,
        actual_cash: cashActualNum,
        system_expected_cup_reg: systemExpectedCupReg,
        system_expected_cup_jumbo: systemExpectedCupJumbo,
        system_expected_liquid_ml: systemExpectedLiquid,
        system_expected_sugar_ml: systemExpectedSugar,
        system_expected_cash: systemExpectedCash,
        discrepancy_cup: totalDiscrepancyCup,
        discrepancy_cup_reg: discrepancyCupReg,
        discrepancy_cup_jumbo: discrepancyCupJumbo,
        discrepancy_liquid: discrepancyLiquid,
        discrepancy_sugar_ml: discrepancySugar,
        discrepancy_cash: discrepancyCash,
        theft_flag: isTheftFlag,
        waste_flag: isWasteFlag,
        employee_debt: employeeDebt,
        notes: mergedNotes,
        online_counts_json: Object.keys(onlineCounts).length ? JSON.stringify(onlineCounts) : null,
      },
    });

    // 6. Blind count hanya dicatat ke log rekonsiliasi/audit, tidak menimpa stok bahan baku kedai (Cup, Gula Cair, Sachet Teh)

    // Kosongkan sisa Larutan Premix Jasmine & Vanilla di akhir shift (dibuang untuk batch baru besok)
    const premixMats = await prisma.rawMaterial.findMany({
      where: { name: { in: ["Larutan Premix Jasmine", "Larutan Premix Vanilla"] } },
      select: { id: true },
    });
    if (premixMats.length > 0) {
      await prisma.boothStock.updateMany({
        where: {
          outlet_id,
          raw_material_id: { in: premixMats.map((m) => m.id) },
        },
        data: { current_stock: 0 },
      });
    }

    // 7. Tandai Shift Kedai Selesai Ditutup (Closed)
    await prisma.outlet.update({
      where: { id: outlet_id },
      data: {
        shift_status: "closed",
        last_closed_at: new Date(),
      },
    });

    // 8. Setoran Kas Fisik Laci saat Tutup Shift Masuk ke Kas Induk Gudang Pusat
    if (cashActualNum > 0) {
      await mutateCentralCash({
        amount: cashActualNum,
        type: "closing_deposit",
        outletId: outlet_id,
        notes: `Setoran kas fisik tutup shift ${targetOutlet?.name || "kedai"}: +Rp ${cashActualNum.toLocaleString("id-ID")}`,
      });
    }

    // Trigger Watchdog agent (non-blocking)
    import("@/lib/agents/dispatcher")
      .then((d) => d.onShiftClosed(closingRecord))
      .catch(() => {});

    return NextResponse.json(
      {
        success: true,
        message: "Laporan Shift Closing berhasil dikirim ke server pusat.",
        shiftClosingId: closingRecord.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Closing API error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data Shift Closing." },
      { status: 500 }
    );
  }
}
