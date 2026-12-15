import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ACTIVE_TX } from "@/lib/sales/tx-filters";
import { bankAmountOf, isCash, isQrisSide } from "@/lib/finance/payment";
import { getAdminPin } from "@/lib/pin";
import { getCentralVault } from "@/lib/centralCash";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const pin = searchParams.get("pin");
    const outletId = searchParams.get("outletId"); // "all" atau spesifik outletId

    const ADMIN_PIN = getAdminPin();
    if (pin !== ADMIN_PIN) {
      return NextResponse.json({ error: "Akses ditolak: PIN Admin tidak valid." }, { status: 401 });
    }

    // 1. Ambil Semua Outlet untuk Filter Dropdown & Hitung Saldo Kas Real-time
    const rawOutlets = await prisma.outlet.findMany({
      orderBy: { code: "asc" },
    });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const outlets = await Promise.all(
      rawOutlets.map(async (outlet) => {
        const isShiftClosed = outlet.shift_status === "closed";
        const shiftStartTime = outlet.last_opened_at ? new Date(outlet.last_opened_at) : todayStart;

        let todayCupsSold = 0;
        let todayFreeCups = 0;
        let todayCashIn = 0;
        let todayExpenseTotal = 0;

        if (!isShiftClosed) {
          // Total cup terjual pada shift aktif (hanya cup berbayar, promo gratis dikecualikan dari target)
          const todayItems = await prisma.transactionItem.findMany({
            where: {
              unit_price: { gt: 0 },
              transaction: {
                ...ACTIVE_TX,
                outlet_id: outlet.id,
                created_at: { gte: shiftStartTime },
              },
            },
            select: { quantity: true },
          });
          todayCupsSold = todayItems.reduce((acc, curr) => acc + (curr.quantity || 0), 0);

          // Total cup promo gratis pada shift aktif
          const freeItems = await prisma.transactionItem.findMany({
            where: {
              unit_price: 0,
              transaction: {
                ...ACTIVE_TX,
                outlet_id: outlet.id,
                created_at: { gte: shiftStartTime },
              },
            },
            select: { quantity: true },
          });
          todayFreeCups = freeItems.reduce((acc, curr) => acc + (curr.quantity || 0), 0);

          const cashTxs = await prisma.transaction.findMany({
            where: {
              ...ACTIVE_TX,
              outlet_id: outlet.id,
              created_at: { gte: shiftStartTime },
              payment_method: { in: ["Cash", "cash", "tunai", "Tunai"] },
            },
            select: { total_amount: true },
          });
          todayCashIn = cashTxs.reduce((acc, curr) => acc + (curr.total_amount || 0), 0);

          const expenses = await prisma.expense.findMany({
            where: {
              outlet_id: outlet.id,
              date: { gte: shiftStartTime },
            },
            select: { amount: true },
          });
          todayExpenseTotal = expenses.reduce((acc, curr) => acc + (curr.amount || 0), 0);
        }

        const initialCash = outlet.initial_cash || 0;
        let currentCashBalance = initialCash + todayCashIn - todayExpenseTotal;
        let lastClosingCash: number | null = null;
        if (isShiftClosed) {
          const lastClosing = await prisma.shiftClosing.findFirst({
            where: { outlet_id: outlet.id },
            orderBy: { created_at: "desc" },
            select: { actual_cash: true },
          });
          if (lastClosing && lastClosing.actual_cash !== undefined) {
            lastClosingCash = lastClosing.actual_cash;
          }
          // Saat shift kasir ditutup dari FE, kas fisik di laci bernilai 0 (uang disetor/disimpan)
          currentCashBalance = 0;
        }

        return {
          ...outlet,
          todayCupsSold,
          todayPaidCups: todayCupsSold,
          todayFreeCups,
          todayTotalCups: todayCupsSold + todayFreeCups,
          todayCashIn,
          todayExpenseTotal,
          currentCashBalance,
          lastClosingCash,
        };
      })
    );

    const outletFilter = outletId && outletId !== "all" ? { outlet_id: outletId } : {};

    // 2. Ambil Shift Closings dengan Relasi Outlet
    const closings = await prisma.shiftClosing.findMany({
      where: outletFilter,
      include: { outlet: true },
      orderBy: { created_at: "desc" },
      take: 50,
    });

    // 3. Ambil Stok Bahan Baku per Outlet
    const boothStocks = await prisma.boothStock.findMany({
      where: outletFilter,
      include: {
        outlet: true,
        raw_material: true,
      },
      orderBy: [{ outlet_id: "asc" }, { raw_material_id: "asc" }],
    });

    // 4. Hitung Penjualan Hari Ini
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayTransactions = await prisma.transaction.findMany({
      where: {
        ...ACTIVE_TX,
        created_at: { gte: today },
        ...outletFilter,
      },
      include: {
        outlet: true,
        items: {
          include: { product: true },
        },
      },
      orderBy: { created_at: "desc" },
    });

    const totalSalesToday = todayTransactions.reduce((sum, tx) => sum + tx.total_amount, 0);
    const qrisSalesToday = todayTransactions
      .filter((t) => isQrisSide(t.payment_method))
      .reduce((sum, tx) => sum + bankAmountOf(tx), 0);
    const cashSalesToday = todayTransactions
      .filter((t) => isCash(t.payment_method))
      .reduce((sum, tx) => sum + tx.total_amount, 0);

    let totalRegCupsSold = 0;
    let totalRegCupsFree = 0;
    let totalJumboCupsSold = 0;
    let totalJumboCupsFree = 0;
    let totalPaidCups = 0;
    let totalFreeCups = 0;
    let totalLiquidMlSold = 0;
    const flavorStats: Record<string, { total: number; paid: number; free: number }> = {};
    const outletSalesMap: Record<
      string,
      { name: string; sales: number; cups: number; paidCups: number; freeCups: number }
    > = {};

    // Init outlet sales map
    for (const out of outlets) {
      outletSalesMap[out.id] = { name: out.name, sales: 0, cups: 0, paidCups: 0, freeCups: 0 };
    }

    for (const tx of todayTransactions) {
      if (outletSalesMap[tx.outlet_id]) {
        outletSalesMap[tx.outlet_id].sales += tx.total_amount;
      }

      for (const item of tx.items) {
        const prodName = item.product.name;
        const isFree = item.unit_price === 0;
        const qty = item.quantity || 0;

        if (!flavorStats[prodName]) {
          flavorStats[prodName] = { total: 0, paid: 0, free: 0 };
        }
        flavorStats[prodName].total += qty;
        if (isFree) {
          flavorStats[prodName].free += qty;
          totalFreeCups += qty;
        } else {
          flavorStats[prodName].paid += qty;
          totalPaidCups += qty;
        }

        if (outletSalesMap[tx.outlet_id]) {
          outletSalesMap[tx.outlet_id].cups += qty;
          if (isFree) {
            outletSalesMap[tx.outlet_id].freeCups += qty;
          } else {
            outletSalesMap[tx.outlet_id].paidCups += qty;
          }
        }

        const isReg = prodName.toLowerCase().includes("reguler");
        const isJumbo = prodName.toLowerCase().includes("jumbo");

        if (isReg) {
          if (isFree) totalRegCupsFree += qty;
          else totalRegCupsSold += qty;
          totalLiquidMlSold += qty * 300;
        } else if (isJumbo) {
          if (isFree) totalJumboCupsFree += qty;
          else totalJumboCupsSold += qty;
          totalLiquidMlSold += qty * 450;
        }
      }
    }

    const sugarLogs = await prisma.sugarRefillLog.findMany({
      orderBy: { created_at: "desc" },
      take: 50,
      include: {
        outlet: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });

    // 5. Ambil Seluruh Master Stock Bahan Baku di Central Kitchen
    const rawMaterials = await prisma.rawMaterial.findMany({
      orderBy: { name: "asc" },
    });

    // 6. Ambil Log Perpindahan Stok (Transfer, Restock, Retur)
    const transferLogs = await prisma.stockTransferLog.findMany({
      orderBy: { created_at: "desc" },
      take: 50,
      include: {
        raw_material: true,
      },
    });

    return NextResponse.json({
      outlets,
      summary: {
        totalSalesToday,
        qrisSalesToday,
        cashSalesToday,
        transactionCount: todayTransactions.length,
        totalPaidCups,
        totalFreeCups,
        totalCups: totalPaidCups + totalFreeCups,
        totalRegCupsSold,
        totalRegCupsFree,
        totalJumboCupsSold,
        totalJumboCupsFree,
        totalLiquidMlSold,
        flavorStats,
        outletSalesList: Object.values(outletSalesMap),
      },
      closings,
      boothStocks,
      rawMaterials,
      transferLogs,
      todayTransactions,
      sugarLogs,
      centralVault: await getCentralVault(),
      centralCashLogs: await prisma.centralCashLog.findMany({
        take: 30,
        orderBy: { created_at: "desc" },
      }),
    }, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (error) {
    console.error("Admin reconciliation fetch error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data rekonsiliasi admin multi-outlet" },
      { status: 500 }
    );
  }
}
