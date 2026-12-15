import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ACTIVE_TX } from "@/lib/sales/tx-filters";
import { getOnlineConfig } from "@/lib/online/config";
import { isValidOrderId } from "@/lib/online/order-id";
import { computePlatformCut } from "@/lib/online/pricing";
import { computePackagingUsage } from "@/lib/online/packaging";
import type { OnlineOrderPayload, PaymentMethod } from "@/lib/online/types";

interface CheckoutItemPayload {
  productId: string;
  quantity: number;
  sugarLevel?: "normal" | "less" | "tawar";
  unitPrice?: number;
  listPrice?: number; // online: harga platform sebelum promo
  onlinePromoId?: string;
  isPromoFree?: boolean;
  isPromoVoucher?: boolean;
  voucherCode?: string;
}

interface IssuedVoucherPayload {
  code: string;
  productName?: string;
  expiresAt: string;
  notes?: string;
}

interface CheckoutRequestBody {
  outletId: string;
  items: CheckoutItemPayload[];
  paymentMethod: PaymentMethod;
  online?: OnlineOrderPayload;
  offlineId?: string; // Client UUID for idempotent offline-first sync
  isOfflineSync?: boolean; // Flag if request comes from background offline queue sync
  issuedVouchers?: IssuedVoucherPayload[];
  redeemedVoucherCode?: string;
  notes?: string;
}

export async function POST(req: Request) {
  try {
    const body: CheckoutRequestBody = await req.json();
    const { outletId, items, paymentMethod = "QRIS", offlineId, isOfflineSync = false } = body;

    // 1. Validation
    if (!outletId) {
      return NextResponse.json(
        { error: "Outlet ID (Kedai) wajib dipilih!" },
        { status: 400 }
      );
    }

    const currentOutlet = await prisma.outlet.findFirst({
      where: {
        OR: [{ id: outletId }, { code: outletId }],
      },
    });

    if (!currentOutlet) {
      return NextResponse.json(
        { error: "Outlet/Kedai tidak ditemukan dalam sistem!" },
        { status: 404 }
      );
    }
    const resolvedOutletId = currentOutlet.id;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Keranjang pesanan masih kosong!" },
        { status: 400 }
      );
    }

    for (const item of items) {
      if (!item.productId || typeof item.quantity !== "number" || item.quantity <= 0) {
        return NextResponse.json(
          { error: `Item atau jumlah tidak valid untuk productId: ${item.productId}` },
          { status: 400 }
        );
      }
    }

    // 1B. Validasi order online (platform, order ID)
    const isOnline = paymentMethod === "Online";
    const platform = isOnline && body.online ? await prisma.platform.findUnique({ where: { id: body.online.platformId } }) : null;
    if (isOnline) {
      if (!body.online || !isValidOrderId(String(body.online.orderId ?? ""))) {
        return NextResponse.json({ error: "Order ID online wajib 3-6 digit angka." }, { status: 400 });
      }
      if (!platform || (!platform.is_active && !isOfflineSync)) {
        return NextResponse.json({ error: "Platform online tidak ditemukan atau tidak aktif." }, { status: 400 });
      }
      if (items.some((i) => i.isPromoFree || i.isPromoVoucher)) {
        return NextResponse.json({ error: "Promo kedai tidak berlaku untuk order online." }, { status: 400 });
      }
    }

    // 2. Idempotency Check (Idempotent replay untuk sinkronisasi offline)
    if (offlineId) {
      const existingTx = await prisma.transaction.findUnique({
        where: { offline_id: offlineId },
        include: {
          items: {
            include: { product: true },
          },
        },
      });

      if (existingTx) {
        return NextResponse.json(
          {
            message: "Transaksi sudah tersimpan sebelumnya (Idempotent replay)",
            transaction: existingTx,
            synced: true,
          },
          { status: 200 }
        );
      }
    }

    // 3. Ambil data produk unik & resep BOM
    const uniqueProductIds = Array.from(new Set(items.map((i) => i.productId)));
    
    // Query seluruh produk berdasarkan ID yang ada di keranjang
    const allMatchingProducts = await prisma.product.findMany({
      where: {
        id: { in: uniqueProductIds },
      },
      include: {
        recipes: {
          include: {
            raw_material: true,
          },
        },
      },
    });

    const foundProductMap = new Map(allMatchingProducts.map((p) => [p.id, p]));
    const missingProductIds = uniqueProductIds.filter((id) => !foundProductMap.has(id));
    const inactiveProducts = allMatchingProducts.filter((p) => !p.active_status);

    // Validasi 3A: Cek produk tidak ditemukan atau dinonaktifkan
    if (missingProductIds.length > 0 || inactiveProducts.length > 0) {
      const errorDetails: string[] = [];
      const problematicIds: string[] = [];
      const problematicNames: string[] = [];

      for (const p of inactiveProducts) {
        errorDetails.push(`"${p.name}" (Status: Dinonaktifkan di master menu)`);
        problematicIds.push(p.id);
        problematicNames.push(p.name);
      }

      for (const id of missingProductIds) {
        errorDetails.push(`ID "${id}" (Tidak terdaftar di database master menu)`);
        problematicIds.push(id);
        problematicNames.push(`ID: ${id}`);
      }

      return NextResponse.json(
        {
          error: `Transaksi Gagal: Produk berikut tidak dapat diproses checkout: ${errorDetails.join(", ")}. Silakan hapus produk ini dari keranjang pesanan.`,
          problematicProductIds: problematicIds,
          problematicProductNames: problematicNames,
        },
        { status: 400 }
      );
    }

    // Validasi 3B: Cek Ketersediaan Menu per Kedai (OutletProduct)
    const outletProducts = await prisma.outletProduct.findMany({
      where: {
        outlet_id: resolvedOutletId,
        product_id: { in: uniqueProductIds },
      },
      include: { product: true },
    });

    const disabledAtOutlet = outletProducts.filter((op) => !op.is_available);
    if (disabledAtOutlet.length > 0 && !isOfflineSync) {
      const disabledNames = disabledAtOutlet.map((op) => `"${op.product.name}"`).join(", ");
      return NextResponse.json(
        {
          error: `Transaksi Gagal: Menu ${disabledNames} sedang dinonaktifkan di ${currentOutlet.name}. Silakan hapus dari keranjang.`,
          problematicProductIds: disabledAtOutlet.map((op) => op.product_id),
          problematicProductNames: disabledAtOutlet.map((op) => op.product.name),
        },
        { status: 400 }
      );
    }

    // Online: harga dari klien; jika kosong pakai harga platform di DB
    const onlinePriceMap = new Map<string, number>();
    if (platform) {
      const rows = await prisma.productPlatformPrice.findMany({ where: { platform_id: platform.id, product_id: { in: uniqueProductIds } } });
      for (const r of rows) onlinePriceMap.set(r.product_id, r.price);
      const noPrice = items.filter((i) => i.unitPrice === undefined && !onlinePriceMap.has(i.productId));
      if (noPrice.length > 0) {
        return NextResponse.json({ error: `Harga online ${platform.name} belum diatur untuk: ${noPrice.map((i) => foundProductMap.get(i.productId)?.name ?? i.productId).join(", ")}.` }, { status: 400 });
      }
    }
    const priceOf = (item: CheckoutItemPayload, fallback: number) =>
      platform ? (item.unitPrice ?? onlinePriceMap.get(item.productId) ?? fallback) : item.isPromoFree || item.unitPrice === 0 ? 0 : item.unitPrice !== undefined ? item.unitPrice : fallback;

    const products = allMatchingProducts;
    const productMap = foundProductMap;

    // 4. Hitung total amount & agregasi pengurangan BOM
    let totalAmount = 0;
    let grossAmount = 0;
    const rawMaterialDeductionMap = new Map<
      string,
      {
        rawMaterialId: string;
        name: string;
        unit: string;
        deductQuantity: number;
      }
    >();

    for (const item of items) {
      const product = productMap.get(item.productId)!;
      const effectiveUnitPrice = priceOf(item, product.price);

      totalAmount += effectiveUnitPrice * item.quantity;
      grossAmount += (platform ? (item.listPrice ?? effectiveUnitPrice) : effectiveUnitPrice) * item.quantity;

      // Jika item merupakan voucher klaim nanti (karena stok teh/gula habis saat order),
      // jangan kurangi bahan baku fisik (Cup, Gula, dll) sekarang karena belum disajikan.
      if (item.isPromoVoucher) {
        continue;
      }

      for (const bom of product.recipes) {
        let requiredAmount = bom.quantity * item.quantity;

        // Potong stok gula cair sesuai opsi gula: Full portion (Jumbo 50ml, Reguler 40ml), Less sugar (20ml), Tawar (0ml)
        const isSugar = bom.raw_material.name.toLowerCase().includes("gula");
        if (isSugar) {
          if (item.sugarLevel === "tawar") {
            requiredAmount = 0; // Tanpa gula sama sekali
          } else if (item.sugarLevel === "less") {
            const perCupSugar = 20; // Standar less sugar: 20ml untuk semua jenis cup (Jumbo & Reguler)
            requiredAmount = perCupSugar * item.quantity;
          } else {
            requiredAmount = bom.quantity * item.quantity; // Normal full portion (Jumbo 50ml, Reguler 40ml)
          }
        }

        if (requiredAmount <= 0) continue;

        const existing = rawMaterialDeductionMap.get(bom.raw_material_id);

        if (existing) {
          existing.deductQuantity += requiredAmount;
        } else {
          rawMaterialDeductionMap.set(bom.raw_material_id, {
            rawMaterialId: bom.raw_material_id,
            name: bom.raw_material.name,
            unit: bom.raw_material.unit,
            deductQuantity: requiredAmount,
          });
        }
      }
    }

    // 4B. Online: duplikat order ID, potongan platform, kemasan online (BOM tambahan)
    let onlineSnapshot: Record<string, string | number> = {};
    if (platform && body.online) {
      const orderId = body.online.orderId;
      if (!isOfflineSync && !body.online.allowDuplicate) {
        const dup = await prisma.transaction.findFirst({
          where: { ...ACTIVE_TX, outlet_id: resolvedOutletId, platform_code: platform.code, platform_order_id: orderId, created_at: { gte: currentOutlet.last_opened_at ?? new Date(new Date().setHours(0, 0, 0, 0)) } },
          select: { id: true },
        });
        if (dup) {
          return NextResponse.json({ error: `Order ID ${orderId} (${platform.name}) sudah dipakai shift ini.`, duplicate: true }, { status: 409 });
        }
      }
      const cut = computePlatformCut(totalAmount, platform.cut_percent, platform.cut_fixed);
      const cfg = await getOnlineConfig(prisma);
      const pack = computePackagingUsage(
        items.map((i) => ({ productName: productMap.get(i.productId)!.name, quantity: i.quantity })),
        cfg.packaging,
        platform.id
      );
      for (const d of pack.deductions) {
        const ex = rawMaterialDeductionMap.get(d.rawMaterialId);
        if (ex) ex.deductQuantity += d.quantity;
        else rawMaterialDeductionMap.set(d.rawMaterialId, { rawMaterialId: d.rawMaterialId, name: d.name, unit: d.unit, deductQuantity: d.quantity });
      }
      onlineSnapshot = {
        platform_code: platform.code,
        platform_name: platform.name,
        platform_order_id: orderId,
        gross_amount: grossAmount,
        promo_discount: Math.max(0, grossAmount - totalAmount),
        platform_cut_percent: platform.cut_percent,
        platform_cut_fixed: platform.cut_fixed,
        platform_cut_amount: cut,
        net_amount: totalAmount - cut,
        packaging_cost: pack.cost,
      };
    }

    // 5. Eksekusi Atomic Transaction untuk Outlet Terpilih
    const result = await prisma.$transaction(async (tx) => {
      const deductions = Array.from(rawMaterialDeductionMap.values());
      const updatedMaterials = [];

      for (const deduction of deductions) {
        // Cari stok bahan baku khusus di kedai/outlet ini
        const boothStock = await tx.boothStock.findUnique({
          where: {
            outlet_id_raw_material_id: {
              outlet_id: resolvedOutletId,
              raw_material_id: deduction.rawMaterialId,
            },
          },
        });

        if (!boothStock) {
          if (isOfflineSync) {
            continue;
          }
          const affectedProducts = items
            .map((i) => productMap.get(i.productId))
            .filter((p) => p && p.recipes.some((r) => r.raw_material_id === deduction.rawMaterialId));
          const affectedNames = Array.from(new Set(affectedProducts.map((p) => `"${p?.name}"`))).join(", ");
          throw new Error(`Data stok bahan "${deduction.name}" untuk menu ${affectedNames || "pesanan"} belum terdaftar di ${currentOutlet.name}.`);
        }

        const dedNameLower = deduction.name.toLowerCase();
        // Kantong teh / premix cair diseduh per teko besar dan bukan acuan disable checkout
        if (
          dedNameLower.includes("kantong teh") ||
          dedNameLower.includes("teh jasmine") ||
          dedNameLower.includes("teh vanilla") ||
          dedNameLower.includes("tea premix") ||
          dedNameLower.includes("teh seduh") ||
          dedNameLower.includes("liquid tea")
        ) {
          continue;
        }

        // Strict Check: Larang jika stok tidak mencukupi / menjadi minus (hanya berlaku jika bukan offline sync)
        if (boothStock.current_stock < deduction.deductQuantity) {
          if (!isOfflineSync) {
            const affectedProducts = items
              .map((i) => productMap.get(i.productId))
              .filter((p) => p && p.recipes.some((r) => r.raw_material_id === deduction.rawMaterialId));
            const affectedNames = Array.from(new Set(affectedProducts.map((p) => `"${p?.name}"`))).join(", ");
            throw new Error(
              `Stok "${deduction.name}" untuk menu ${affectedNames || "pesanan"} di ${currentOutlet.name} tidak mencukupi! Sisa: ${Math.round(
                boothStock.current_stock
              )} ${deduction.unit}, dibutuhkan: ${deduction.deductQuantity} ${deduction.unit}.`
            );
          } else {
            // Catat selisih stok ke audit log jika sinkronisasi transaksi offline mendapati defisit stok
            try {
              await tx.agentEventLog.create({
                data: {
                  agent_name: "stock_manager",
                  event_type: "stock_low",
                  outlet_id: resolvedOutletId,
                  summary: `Sinkronisasi transaksi offline #${offlineId || ""} di ${currentOutlet.name} mengalami defisit stok "${deduction.name}". Dibutuhkan: ${deduction.deductQuantity} ${deduction.unit}, sisa tercatat: ${boothStock.current_stock} ${deduction.unit}.`,
                  details: JSON.stringify({
                    outletId: resolvedOutletId,
                    rawMaterialId: deduction.rawMaterialId,
                    needed: deduction.deductQuantity,
                    available: boothStock.current_stock,
                    offlineId,
                  }),
                },
              });
            } catch {}
          }
        }

        // Potong stok mandiri outlet (clamp minimal 0 jika offline sync)
        const newStock = isOfflineSync
          ? Math.max(0, boothStock.current_stock - deduction.deductQuantity)
          : boothStock.current_stock - deduction.deductQuantity;

        const updated = await tx.boothStock.update({
          where: {
            outlet_id_raw_material_id: {
              outlet_id: resolvedOutletId,
              raw_material_id: deduction.rawMaterialId,
            },
          },
          data: {
            current_stock: newStock,
          },
        });

        updatedMaterials.push({
          id: deduction.rawMaterialId,
          name: deduction.name,
          unit: deduction.unit,
          deducted: deduction.deductQuantity,
          remainingStock: updated.current_stock,
        });
      }

      // Otomatis potong stok Larutan Premix Jasmine / Vanilla di BoothStock kedai (Reguler 180ml, Jumbo 200ml)
      let premixJasmineMl = 0;
      let premixVanillaMl = 0;
      for (const item of items) {
        if (item.isPromoVoucher) continue;
        const prod = productMap.get(item.productId);
        if (!prod) continue;
        const pLower = prod.name.toLowerCase();
        if (
          pLower.includes("topping") ||
          pLower.includes("aren latte") ||
          pLower.includes("coconut latte") ||
          pLower.includes("kopi") ||
          pLower.includes("coffee")
        ) {
          continue;
        }
        const mlPerCup = pLower.includes("reguler") ? 180 : 200;
        const totalItemMl = mlPerCup * item.quantity;
        if (pLower.includes("jasmine")) {
          premixJasmineMl += totalItemMl;
        } else {
          premixVanillaMl += totalItemMl;
        }
      }

      for (const premixEntry of [
        { name: "Larutan Premix Jasmine", ml: premixJasmineMl },
        { name: "Larutan Premix Vanilla", ml: premixVanillaMl },
      ]) {
        if (premixEntry.ml <= 0) continue;
        const premixMat = await tx.rawMaterial.findFirst({ where: { name: premixEntry.name } });
        if (!premixMat) continue;
        const existingPremix = await tx.boothStock.findUnique({
          where: {
            outlet_id_raw_material_id: {
              outlet_id: resolvedOutletId,
              raw_material_id: premixMat.id,
            },
          },
        });
        if (existingPremix) {
          const nextPremix = Math.max(0, existingPremix.current_stock - premixEntry.ml);
          await tx.boothStock.update({
            where: { id: existingPremix.id },
            data: { current_stock: nextPremix },
          });
          updatedMaterials.push({
            id: premixMat.id,
            name: premixMat.name,
            unit: premixMat.unit,
            deducted: premixEntry.ml,
            remainingStock: nextPremix,
          });
        }
      }

      // Buat Transaksi Penjualan yang terikat dengan Outlet
      const createdTransaction = await tx.transaction.create({
        data: {
          outlet_id: resolvedOutletId,
          total_amount: totalAmount,
          payment_method: paymentMethod,
          offline_id: offlineId || null,
          ...onlineSnapshot,
          items: {
            create: items.map((item) => {
              const product = productMap.get(item.productId)!;
              const effectivePrice = priceOf(item, product.price);

              return {
                product_id: item.productId,
                quantity: item.quantity,
                unit_price: effectivePrice,
                ...(platform ? { list_price: item.listPrice ?? effectivePrice, online_promo_id: item.onlinePromoId ?? null } : {}),
              };
            }),
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: { id: true, name: true, price: true },
              },
            },
          },
        },
      });

      // Simpan data voucher promo baru yang diterbitkan di transaksi ini (jika ada)
      if (!isOnline && body.issuedVouchers && Array.isArray(body.issuedVouchers) && body.issuedVouchers.length > 0) {
        for (const v of body.issuedVouchers) {
          await tx.promoVoucher.create({
            data: {
              code: v.code.trim().toUpperCase(),
              outlet_id: resolvedOutletId,
              product_name: v.productName || "Jasmine Poci Iced Tea (Jumbo)",
              status: "active",
              expires_at: new Date(v.expiresAt),
              notes: v.notes || "Diterbitkan pada pesanan #" + (offlineId || "POS"),
            },
          });
        }
      }

      // Jika transaksi ini menukarkan voucher, tandai voucher sebagai "redeemed"
      if (!isOnline && body.redeemedVoucherCode) {
        await tx.promoVoucher.updateMany({
          where: {
            code: body.redeemedVoucherCode.trim().toUpperCase(),
            status: "active",
          },
          data: {
            status: "redeemed",
            redeemed_at: new Date(),
            redeemed_tx_id: createdTransaction.id,
          },
        });
      }

      return {
        transaction: createdTransaction,
        materialsDeducted: updatedMaterials,
      };
    });

    // Trigger Stock Manager agent (non-blocking)
    import("@/lib/agents/dispatcher")
      .then((d) => d.onCheckout(resolvedOutletId, result.materialsDeducted || []))
      .catch(() => {});

    return NextResponse.json(
      {
        success: true,
        transaction: result.transaction,
        inventoryDeductions: result.materialsDeducted,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Multi-outlet checkout error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Gagal memproses transaksi checkout.",
      },
      { status: 400 }
    );
  }
}
