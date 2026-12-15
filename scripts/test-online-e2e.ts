/**
 * E2E Online Order (GoFood) — otomatisasi docs/SKENARIO_UJI_TABLET_ONLINE.md (bagian yang bisa lewat HTTP).
 * Pola sama dengan scripts/test-kasir.ts: server harus jalan di TEST_BASE_URL, DB di-snapshot lalu dipulihkan
 * (kecuali --keep-data). Platform uji memakai kode unik e2e-xxxx, jadi platform asli tidak disentuh.
 * Jalankan saat kedai TUTUP dan build baru sudah aktif.
 */

import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { saveOfflineTransaction, getPendingTransactions, syncPendingTransactions } from "../lib/offline-sync";
import { generateEscPosBuffer, generateReceiptText, CASH_DRAWER_KICK_BYTES, type ReceiptData } from "../lib/escpos-printer";
import { onlineEscPosBytes, onlineReceiptText } from "../lib/receipt/online-receipt";
import { computePlatformCut } from "../lib/online/pricing";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const KEEP_DATA = process.argv.includes("--keep-data");
const DB_PATH = path.join(process.cwd(), "prisma", "dev.db");
const TMP_SNAPSHOT = path.join(process.cwd(), "backups", "_tmp_pre_test_online.sqlite");

function loadDotEnvIfNeeded() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
loadDotEnvIfNeeded();

const GATE_SECRET = process.env.GATE_SECRET || "tehpoci2024";
const GATE_SIGN_KEY = process.env.GATE_SIGN_KEY || "c8f4a1b9e2d7e5f3a6b8c1d4e7f9a2b5";
const AUTH_GATE_COOKIE = `gate_token=${crypto.createHmac("sha256", GATE_SIGN_KEY).update(GATE_SECRET).digest("hex")}`;

const prisma = new PrismaClient();

interface TestResult {
  id: string;
  type: "Positif" | "Negatif" | "Audit";
  title: string;
  passed: boolean;
  detail?: string;
}
const results: TestResult[] = [];

async function runCase(id: string, type: TestResult["type"], title: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ id, type, title, passed: true });
    console.log(`  ✅ [${id}] (${type}) ${title}`);
  } catch (err: any) {
    const msg = err?.message || String(err);
    results.push({ id, type, title, passed: false, detail: msg });
    console.error(`  ❌ [${id}] (${type}) ${title}\n     -> ${msg}`);
  }
}

async function apiJson<T = any>(urlPath: string, init?: RequestInit): Promise<{ status: number; ok: boolean; data: T }> {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    ...init,
    redirect: "manual",
    headers: { "Content-Type": "application/json", Cookie: AUTH_GATE_COOKIE, ...((init?.headers as Record<string, string>) || {}) },
  });
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { status: res.status, ok: res.ok, data };
}
const post = (p: string, body: unknown) => apiJson(p, { method: "POST", body: JSON.stringify(body) });

function setupBrowserShims() {
  const store = new Map<string, string>();
  const storageShim = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, "localStorage", { value: storageShim, configurable: true, writable: true });
  Object.defineProperty(globalThis, "window", {
    value: {
      localStorage: storageShim,
      btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
      atob: (s: string) => Buffer.from(s, "base64").toString("binary"),
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "navigator", { value: { onLine: true, userAgent: "node-test" }, configurable: true, writable: true });

  const originalFetch = globalThis.fetch.bind(globalThis);
  (globalThis as any).fetch = (input: RequestInfo | URL, init?: RequestInit) =>
    typeof input === "string" && input.startsWith("/")
      ? originalFetch(`${BASE_URL}${input}`, { ...init, headers: { Cookie: AUTH_GATE_COOKIE, ...((init?.headers as Record<string, string>) || {}) } })
      : originalFetch(input, init);
  return { storage: storageShim, restoreFetch: () => void ((globalThis as any).fetch = originalFetch) };
}

const rnd = (n: number) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, "0");
const uniqueOrderId = (used: Set<string>) => {
  let id: string;
  do id = String(100 + Math.floor(Math.random() * 899900)); while (used.has(id));
  used.add(id);
  return id;
};
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const idx = (buf: Buffer, needle: Buffer | string | number[]) => buf.indexOf(Buffer.isBuffer(needle) ? needle : Buffer.from(needle as any));

async function main() {
  console.log("================================================================");
  console.log("  TEH CAP POCI — E2E ONLINE ORDER (docs/SKENARIO_UJI_TABLET_ONLINE.md)");
  console.log(`  Target Server: ${BASE_URL}`);
  console.log("================================================================\n");

  const ping = await apiJson("/api/products").catch(() => null);
  if (!ping || !ping.ok || !Array.isArray(ping.data?.outlets)) {
    throw new Error(`Server tidak merespons dengan benar di ${BASE_URL}. Jalankan server terlebih dahulu sebelum mengeksekusi test.`);
  }
  if (!fs.existsSync(DB_PATH)) throw new Error(`Database tidak ditemukan di: ${DB_PATH}`);
  fs.mkdirSync(path.dirname(TMP_SNAPSHOT), { recursive: true });
  fs.copyFileSync(DB_PATH, TMP_SNAPSHOT);

  const shims = setupBrowserShims();

  try {
    const outlet = await prisma.outlet.findUnique({ where: { code: "OUT-01" } });
    assert.ok(outlet, "Outlet OUT-01 wajib ada.");
    const prodByName = async (name: string) => {
      const p = await prisma.product.findFirst({ where: { name, active_status: true } });
      assert.ok(p, `Produk aktif "${name}" tidak ditemukan.`);
      return p;
    };
    const prodA = await prodByName("Jasmine Poci Iced Tea (Reguler)");
    const prodB = await prodByName("Jasmine Poci Iced Tea (Jumbo)");
    const prodC = await prodByName("Thai Iced Tea (Jumbo)"); // sengaja TANPA harga online

    // Stok kedai cukup untuk semua bahan resep + 1 bahan kemasan (bukan bahan resep produk uji).
    const recipes = await prisma.bOM_Recipe.findMany({ where: { product_id: { in: [prodA.id, prodB.id, prodC.id] } }, include: { raw_material: true } });
    const setStock = (rawId: string, qty: number) =>
      prisma.boothStock.upsert({
        where: { outlet_id_raw_material_id: { outlet_id: outlet.id, raw_material_id: rawId } },
        update: { current_stock: qty },
        create: { outlet_id: outlet.id, raw_material_id: rawId, current_stock: qty },
      });
    const stockOf = async (rawId: string) =>
      (await prisma.boothStock.findUnique({ where: { outlet_id_raw_material_id: { outlet_id: outlet.id, raw_material_id: rawId } } }))?.current_stock ?? 0;
    for (const r of recipes) await setStock(r.raw_material_id, 100000);
    const recipeIds = new Set(recipes.map((r) => r.raw_material_id));
    const packMat = await prisma.rawMaterial.findFirst({ where: { id: { notIn: [...recipeIds] }, recipes: { none: {} } } });
    assert.ok(packMat, "Butuh 1 RawMaterial di luar resep produk uji untuk kemasan.");
    await setStock(packMat.id, 1000);
    const cupRecipe = recipes.find((r) => r.product_id === prodA.id && /cup/i.test(r.raw_material.name));
    assert.ok(cupRecipe, "Resep produk A harus punya bahan Cup.");

    // Shift baru dimulai sekarang: hitungan closing/duplikat hanya melihat order uji ini.
    await prisma.outlet.update({ where: { id: outlet.id }, data: { shift_status: "open", initial_cash: 0, last_opened_at: new Date(Date.now() - 2000) } });

    // ---- Setup lewat admin API ----
    console.log("▶ SETUP (admin API)");
    const CUT_PCT = 20, CUT_FIXED = 500, PACK_COST = 500;
    const code = `e2e-${rnd(4)}`;
    const mkPlatform = async (c: string, name: string) => {
      const r = await post("/api/admin/online/platforms", { action: "create", code: c, name, cutPercent: CUT_PCT, cutFixed: CUT_FIXED, sortOrder: 99 });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      return r.data.platform as { id: string; code: string; name: string };
    };
    const platform = await mkPlatform(code, "GoFood");
    const inactivePlatform = await mkPlatform(`e2e-${rnd(4)}x`, "GrabFood");
    assert.equal((await post("/api/admin/online/platforms", { action: "toggle", id: inactivePlatform.id, isActive: false })).status, 200);
    const priceA = prodA.price + 2500, priceB = prodB.price + 1500; // beda dari harga kedai
    const pr = await post("/api/admin/online/prices", {
      action: "upsert_many",
      items: [
        { productId: prodA.id, platformId: platform.id, price: priceA },
        { productId: prodB.id, platformId: platform.id, price: priceB },
        { productId: prodA.id, platformId: inactivePlatform.id, price: priceA },
      ],
    });
    assert.equal(pr.status, 200, JSON.stringify(pr.data));
    const pk = await post("/api/admin/online/packaging", { action: "create", rawMaterialId: packMat.id, platformId: platform.id, quantity: 1, per: "order", unitCost: PACK_COST });
    assert.equal(pk.status, 200, JSON.stringify(pk.data));

    const reportUrl = `/api/admin/financial-report?outletId=${outlet.id}&period=today`;
    const reportBefore = (await apiJson(reportUrl)).data;
    assert.ok(reportBefore.channels && reportBefore.ringkasan, "financial-report harus punya channels & ringkasan (build baru?).");

    const used = new Set<string>();
    const online = (orderId: string, allowDuplicate?: boolean, p = platform) => ({
      platformId: p.id, platformCode: p.code, platformName: p.name, orderId, gross: 0, promoDiscount: 0, ...(allowDuplicate ? { allowDuplicate } : {}),
    });
    const onlineItems = [
      { productId: prodA.id, quantity: 2, unitPrice: priceA, listPrice: priceA },
      { productId: prodB.id, quantity: 1, unitPrice: priceB, listPrice: priceB },
    ];
    const checkout = (extra: Record<string, unknown>) => post("/api/checkout", { outletId: outlet.id, ...extra });
    const onlineCheckout = (orderId: string, o: Record<string, unknown> = {}) =>
      checkout({ items: onlineItems, paymentMethod: "Online", online: online(orderId), ...o });

    // =====================================================================
    // A3 / B — regresi transaksi kedai
    // =====================================================================
    console.log("\n▶ A3 / B — REGRESI OFFLINE (Tunai & QRIS)");
    let cashTotal = 0, qrisTotal = 0;
    const cashTxIds: string[] = [];

    await runCase("B1", "Positif", "Tunai: checkout 201 + struk ada laci, DITERIMA, KEMBALI", async () => {
      const cashBefore = await prisma.transaction.count({ where: { outlet_id: outlet.id, payment_method: "Cash" } });
      const r = await checkout({ items: [{ productId: prodA.id, quantity: 1 }], paymentMethod: "Cash", offlineId: `e2e-cash-${rnd(8)}` });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      cashTotal = r.data.transaction.total_amount;
      assert.equal(cashTotal, prodA.price);
      cashTxIds.push(r.data.transaction.id);
      assert.equal(await prisma.transaction.count({ where: { outlet_id: outlet.id, payment_method: "Cash" } }), cashBefore + 1);
      const data: ReceiptData = {
        orderId: r.data.transaction.id, outletName: outlet.name, outletCode: outlet.code,
        items: [{ name: prodA.name, quantity: 1, price: prodA.price, subtotal: prodA.price }],
        totalAmount: cashTotal, paymentMethod: "Cash", cashReceived: cashTotal + 5000, cashChange: 5000, timestamp: new Date().toISOString(),
      };
      const bytes = Buffer.from(generateEscPosBuffer(data));
      assert.ok(idx(bytes, [...CASH_DRAWER_KICK_BYTES]) >= 0, "laci tidak ditendang");
      const text = bytes.toString("latin1");
      assert.ok(text.includes("DITERIMA") && text.includes("KEMBALI"));
    });

    await runCase("B2", "Positif", "QRIS: checkout 201 + struk tanpa kick laci", async () => {
      const r = await checkout({ items: [{ productId: prodA.id, quantity: 1 }], paymentMethod: "QRIS", offlineId: `e2e-qris-${rnd(8)}` });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      qrisTotal = r.data.transaction.total_amount;
      const data: ReceiptData = {
        orderId: r.data.transaction.id, outletName: outlet.name, outletCode: outlet.code,
        items: [{ name: prodA.name, quantity: 1, price: prodA.price, subtotal: prodA.price }],
        totalAmount: qrisTotal, paymentMethod: "QRIS", timestamp: new Date().toISOString(),
      };
      const bytes = Buffer.from(generateEscPosBuffer(data));
      assert.equal(idx(bytes, [...CASH_DRAWER_KICK_BYTES]), -1, "QRIS tidak boleh membuka laci");
      assert.ok(!bytes.toString("latin1").includes("DITERIMA"));
    });

    await runCase("B3", "Positif", "Voucher promo walk-in: tersimpan di server & tercetak di struk offline", async () => {
      const voucherCode = `E2E${rnd(5)}`;
      const r = await checkout({
        items: [{ productId: prodA.id, quantity: 1 }], paymentMethod: "QRIS", offlineId: `e2e-vch-${rnd(8)}`,
        issuedVouchers: [{ code: voucherCode, productName: prodA.name, expiresAt: new Date(Date.now() + 864e5).toISOString() }],
      });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      qrisTotal += r.data.transaction.total_amount;
      assert.ok(await prisma.promoVoucher.findFirst({ where: { code: voucherCode, status: "active" } }));
      const text = generateReceiptText({
        orderId: "X", outletName: outlet.name, outletCode: outlet.code, items: [], totalAmount: prodA.price, paymentMethod: "QRIS",
        timestamp: new Date().toISOString(), promoVoucher: { code: voucherCode, title: "Voucher", validUntil: "besok", outletName: outlet.name },
      });
      assert.ok(text.includes(voucherCode), "kode voucher tidak ada di struk offline");
    });

    // =====================================================================
    // C — order online, sisi server
    // =====================================================================
    console.log("\n▶ C — ALUR ONLINE ORDER (server)");
    await runCase("C4", "Negatif", "Order ID < 3 digit ditolak 400", async () => {
      const r = await onlineCheckout("12");
      assert.equal(r.status, 400);
    });
    await runCase("C5", "Negatif", "Order ID > 6 digit ditolak 400", async () => {
      assert.equal((await onlineCheckout("1234567")).status, 400);
    });
    await runCase("C5b", "Negatif", "Order ID non-angka ditolak 400", async () => {
      assert.equal((await onlineCheckout("12a")).status, 400);
      assert.equal((await onlineCheckout("")).status, 400);
    });

    const id1 = uniqueOrderId(used);
    const expTotal = 2 * priceA + priceB;
    const expCut = computePlatformCut(expTotal, CUT_PCT, CUT_FIXED);
    let tx1: any;
    let stockBefore: { pack: number; cup: number };
    let stockAfter: { pack: number; cup: number };

    await runCase("C6", "Positif", "Order ID valid (3-6 digit) diterima, 201", async () => {
      stockBefore = { pack: await stockOf(packMat.id), cup: await stockOf(cupRecipe.raw_material_id) };
      const r = await onlineCheckout(id1);
      assert.equal(r.status, 201, JSON.stringify(r.data)); // route memakai 201 untuk checkout sukses
      tx1 = r.data.transaction;
      stockAfter = { pack: await stockOf(packMat.id), cup: await stockOf(cupRecipe.raw_material_id) };
    });

    await runCase("C7", "Positif", "Harga item = harga online (bukan harga kedai); list_price tersnapshot", async () => {
      assert.ok(tx1, "C6 gagal");
      const byProd = new Map<string, any>(tx1.items.map((i: any) => [i.product_id, i]));
      assert.equal(byProd.get(prodA.id).unit_price, priceA);
      assert.equal(byProd.get(prodA.id).list_price, priceA);
      assert.equal(byProd.get(prodB.id).unit_price, priceB);
      assert.notEqual(priceA, prodA.price);
    });

    await runCase("C8", "Positif", "Snapshot online di Transaction konsisten dengan potongan terkonfigurasi", async () => {
      const t = await prisma.transaction.findUnique({ where: { id: tx1.id } });
      assert.ok(t);
      assert.equal(t.payment_method, "Online");
      assert.equal(t.status, "completed");
      assert.equal(t.platform_code, platform.code);
      assert.equal(t.platform_order_id, id1);
      assert.equal(t.total_amount, expTotal);
      assert.equal(t.gross_amount, expTotal);
      assert.equal(t.promo_discount, 0);
      assert.equal(t.platform_cut_percent, CUT_PCT);
      assert.equal(t.platform_cut_fixed, CUT_FIXED);
      assert.equal(t.platform_cut_amount, expCut);
      assert.equal(t.net_amount, expTotal - expCut);
      assert.equal(t.packaging_cost, PACK_COST);
    });

    await runCase("C8b", "Positif", "Stok terpotong: cup sesuai resep + 1 kemasan per order", async () => {
      assert.equal(stockBefore.pack - stockAfter.pack, 1);
      const cups = (cupRecipe.product_id === prodA.id ? 2 * cupRecipe.quantity : 0); // 2x produk A
      const cupB = recipes.find((r) => r.product_id === prodB.id && r.raw_material_id === cupRecipe.raw_material_id);
      assert.equal(stockBefore.cup - stockAfter.cup, cups + (cupB?.quantity ?? 0));
    });

    // =====================================================================
    // S — struk online (bytes)
    // =====================================================================
    console.log("\n▶ S — STRUK ONLINE (bytes)");
    const receipt: ReceiptData = {
      orderId: "NOTA-E2E", outletName: outlet.name, outletCode: outlet.code,
      items: [
        { name: prodA.name, quantity: 2, price: priceA, subtotal: 2 * priceA },
        { name: prodB.name, quantity: 1, price: priceB, subtotal: priceB },
      ],
      totalAmount: expTotal, paymentMethod: "Online", online: { platformCode: platform.code, platformName: "GoFood", orderId: id1, logoUrl: null },
      timestamp: new Date().toISOString(),
    };
    const rBytes = Buffer.from(onlineEscPosBytes(receipt as any, null));
    const rLatin = rBytes.toString("latin1");
    const rText = onlineReceiptText(receipt as any);
    const fmt = (n: number) => n.toLocaleString("id-ID");

    await runCase("S1", "Positif", "Order ID besar (GS ! 4x) tercetak paling atas, sebelum logo", async () => {
      const big = idx(rBytes, [0x1d, 0x21, 0x33]);
      const idPos = idx(rBytes, `#${id1}`);
      const logo = idx(rBytes, [0x1d, 0x76, 0x30]);
      assert.ok(big >= 0 && big < idPos, "ukuran 4x harus sebelum order ID");
      assert.ok(logo > idPos, "logo harus setelah order ID");
    });
    await runCase("S3", "Positif", "Judul PESANAN ONLINE + nama platform", async () => {
      assert.ok(rLatin.includes("PESANAN ONLINE - GOFOOD") && rText.includes("PESANAN ONLINE - GOFOOD"));
    });
    await runCase("S4", "Positif", "Harga item = harga online", async () => {
      assert.ok(rLatin.includes(`@${fmt(priceA)}`) && rLatin.includes(`@${fmt(priceB)}`));
      assert.ok(!rLatin.includes(`@${fmt(prodA.price)}`));
    });
    await runCase("S5", "Positif", "Baris DIBAYAR VIA GOFOOD + LUNAS", async () => {
      assert.match(rLatin, /DIBAYAR VIA\s+GOFOOD/);
      assert.match(rText, /DIBAYAR VIA\s+GOFOOD/);
      assert.ok(rLatin.includes("LUNAS"));
    });
    await runCase("S6", "Negatif", "Tidak ada DITERIMA/KEMBALI/voucher/potongan/net di struk online", async () => {
      const net = fmt(expTotal - expCut), cut = fmt(expCut);
      for (const s of [rLatin, rText]) {
        for (const bad of [/DITERIMA/, /KEMBALI/, /VOUCHER/, /POTONGAN/, /\bNET\b/]) assert.ok(!bad.test(s.toUpperCase()), `ada ${bad}`);
        assert.ok(!s.includes(net) && !s.includes(`Rp ${cut}`), "nilai net/potongan bocor");
      }
    });
    await runCase("S7", "Negatif", "Tidak ada kick laci di struk online", async () => {
      assert.equal(idx(rBytes, [...CASH_DRAWER_KICK_BYTES]), -1);
      assert.equal(idx(Buffer.from(generateEscPosBuffer(receipt)), [...CASH_DRAWER_KICK_BYTES]), -1);
    });

    // =====================================================================
    // D — kasus khusus
    // =====================================================================
    console.log("\n▶ D — KASUS KHUSUS");
    let tx1b: any;
    await runCase("D1", "Negatif", "Order ID sama -> 409 duplicate:true; allowDuplicate -> 201", async () => {
      const dup = await onlineCheckout(id1);
      assert.equal(dup.status, 409);
      assert.equal(dup.data.duplicate, true);
      const ok = await checkout({ items: onlineItems, paymentMethod: "Online", online: online(id1, true) });
      assert.equal(ok.status, 201, JSON.stringify(ok.data));
      tx1b = ok.data.transaction;
    });
    await runCase("D3", "Negatif", "Produk tanpa harga online ditolak 400 (pesan harga online)", async () => {
      const r = await checkout({ items: [{ productId: prodC.id, quantity: 1 }], paymentMethod: "Online", online: online(uniqueOrderId(used)) });
      assert.equal(r.status, 400);
      assert.match(String(r.data.error), /Harga online/, `pesan error: ${r.data.error}`);
    });
    await runCase("D3b", "Negatif", "Platform nonaktif ditolak 400", async () => {
      const r = await checkout({
        items: [{ productId: prodA.id, quantity: 1, unitPrice: priceA, listPrice: priceA }], paymentMethod: "Online",
        online: online(uniqueOrderId(used), false, inactivePlatform as any),
      });
      assert.equal(r.status, 400);
    });
    await runCase("D3c", "Negatif", "Promo kedai (gratis/voucher) di order online ditolak 400", async () => {
      for (const flag of ["isPromoFree", "isPromoVoucher"]) {
        const r = await checkout({
          items: [{ productId: prodA.id, quantity: 1, unitPrice: priceA, [flag]: true }], paymentMethod: "Online", online: online(uniqueOrderId(used)),
        });
        assert.equal(r.status, 400, flag);
      }
    });

    const id3 = uniqueOrderId(used);
    let replayTx: any;
    await runCase("D4", "Positif", "Antrean offline: replay lib/offline-sync mempertahankan field platform", async () => {
      shims.storage.clear();
      const offlineId = `e2e-off-${rnd(8)}`;
      saveOfflineTransaction({
        offlineId, outletId: outlet.id, paymentMethod: "Online", totalAmount: priceA + priceB,
        online: { ...online(id3), gross: priceA + priceB },
        items: [
          { productId: prodA.id, productName: prodA.name, quantity: 1, price: priceA, listPrice: priceA },
          { productId: prodB.id, productName: prodB.name, quantity: 1, price: priceB, listPrice: priceB },
        ],
      });
      assert.equal(getPendingTransactions().length, 1);
      const s = await syncPendingTransactions();
      assert.equal(s.syncedCount, 1, JSON.stringify(getPendingTransactions()));
      assert.equal(getPendingTransactions().length, 0);
      replayTx = await prisma.transaction.findUnique({ where: { offline_id: offlineId }, include: { items: true } });
      assert.ok(replayTx);
      assert.equal(replayTx.payment_method, "Online");
      assert.equal(replayTx.platform_code, platform.code);
      assert.equal(replayTx.platform_order_id, id3);
      assert.equal(replayTx.net_amount, priceA + priceB - computePlatformCut(priceA + priceB, CUT_PCT, CUT_FIXED));
      assert.ok(replayTx.items.every((i: any) => i.list_price !== null));
    });

    // Hitungan DB independen untuk E/F: semua order uji platform (belum batal).
    const platformTxs = () => prisma.transaction.findMany({ where: { platform_code: platform.code }, include: { items: true } });
    const activeTxs = (await platformTxs()).filter((t) => t.status !== "cancelled");
    const nOrders = activeTxs.length;

    // =====================================================================
    // E — tutup shift
    // =====================================================================
    console.log("\n▶ E — TUTUP SHIFT");
    await runCase("E1", "Positif", "GET /api/closing?online=1 memuat hitungan sistem per platform", async () => {
      assert.equal(nOrders, 3);
      const r = await apiJson(`/api/closing?online=1&outletId=${outlet.id}`);
      assert.equal(r.status, 200);
      const row = r.data.onlineCounts.find((c: any) => c.code === platform.code);
      assert.ok(row, "platform uji tidak ada di onlineCounts");
      assert.equal(row.system, nOrders);
      assert.ok(!r.data.onlineCounts.some((c: any) => c.code === inactivePlatform.code), "platform nonaktif tanpa order tidak boleh tampil");
    });

    const closingBody = (online_counts: unknown, extra: Record<string, unknown> = {}) => ({
      outlet_id: outlet.id, actual_cup_reg: 0, actual_cup_jumbo: 0, actual_liquid_ml: 0, actual_cash: 0, online_counts, ...extra,
    });
    const closingRow = async (id: string) => prisma.shiftClosing.findUnique({ where: { id } });

    await runCase("E3", "Positif", "Hitungan +1: selisih +1, system diisi server (client tidak bisa menimpa)", async () => {
      const bad = await post("/api/closing", closingBody({ [platform.code]: { actual: nOrders + 1, system: 99 } }));
      assert.equal(bad.status, 400, "objek actual/system dari klien harus ditolak");
      const neg = await post("/api/closing", closingBody({ [platform.code]: -1 }));
      assert.equal(neg.status, 400);
      const r = await post("/api/closing", closingBody({ [platform.code]: nOrders + 1 }, { online_system: { [platform.code]: 99 } }));
      assert.equal(r.status, 201, JSON.stringify(r.data));
      const c = JSON.parse((await closingRow(r.data.shiftClosingId))!.online_counts_json || "{}");
      assert.deepEqual(c[platform.code], { actual: nOrders + 1, system: nOrders, diff: 1 });
    });

    await runCase("E2", "Positif", "Hitungan benar: selisih 0, system hasil hitung server", async () => {
      const r = await post("/api/closing", closingBody({ [platform.code]: nOrders }));
      assert.equal(r.status, 201, JSON.stringify(r.data));
      const rec = (await closingRow(r.data.shiftClosingId))!;
      assert.deepEqual(JSON.parse(rec.online_counts_json!)[platform.code], { actual: nOrders, system: nOrders, diff: 0 });
    });

    await runCase("E4", "Positif", "Kas diharapkan hanya Tunai; order online tidak menambah kas laci", async () => {
      const r = await post("/api/closing", closingBody({ [platform.code]: nOrders }));
      assert.equal(r.status, 201);
      const rec = (await closingRow(r.data.shiftClosingId))!;
      assert.equal(rec.system_expected_cash, cashTotal, `expected ${rec.system_expected_cash} vs tunai ${cashTotal}`);
    });

    await runCase("E5", "Positif", "Catatan closing berisi baris [Online] GoFood x/y", async () => {
      const r = await post("/api/closing", closingBody({ [platform.code]: nOrders + 1 }));
      assert.equal(r.status, 201);
      const rec = (await closingRow(r.data.shiftClosingId))!;
      assert.ok(rec.notes?.includes(`[Online] GoFood ${nOrders + 1}/${nOrders} (+1)`), `notes: ${rec.notes}`);
    });

    // =====================================================================
    // F — backoffice (financial-report, outlets, cancel)
    // =====================================================================
    console.log("\n▶ F — BACKOFFICE");
    const rep = (await apiJson(reportUrl)).data;
    const sumOf = (k: (t: any) => number) => sum(activeTxs.map(k));
    const expRevenue = sumOf((t) => t.total_amount), expNet = sumOf((t) => t.net_amount);
    const cupsOf = (t: any) => sum(t.items.map((i: any) => i.quantity)); // semua produk uji = cup (bukan topping)
    const expCups = sumOf(cupsOf);

    await runCase("F6", "Positif", "channels: baris platform uji (order, cup, omzet, net, rata-rata) cocok dengan order uji", async () => {
      const row = rep.channels.platforms.find((p: any) => p.code === platform.code);
      assert.ok(row, "baris platform tidak ada");
      assert.equal(row.orders, nOrders);
      assert.equal(row.cups, expCups);
      assert.equal(row.revenue, expRevenue);
      assert.equal(row.net, expNet);
      assert.equal(row.cut, expRevenue - expNet);
      assert.equal(row.avgOrder, Math.round(expRevenue / nOrders));
      assert.equal(row.packagingCost, nOrders * PACK_COST);
      const d = (k: string) => rep.channels.online[k] - reportBefore.channels.online[k];
      assert.equal(d("orders"), nOrders);
      assert.equal(d("gross"), expRevenue);
      assert.equal(d("net"), expNet);
    });

    await runCase("F7", "Positif", "Kas: Online tidak masuk Tunai; masuk sisi bank sebesar net", async () => {
      const dCash = rep.summary.cashRevenue - reportBefore.summary.cashRevenue;
      const dQris = rep.summary.qrisRevenue - reportBefore.summary.qrisRevenue;
      assert.equal(dCash, cashTotal);
      assert.equal(dQris, qrisTotal + expNet);
      assert.equal(rep.summary.totalRevenue - reportBefore.summary.totalRevenue, cashTotal + qrisTotal + expRevenue);
    });

    await runCase("F5", "Positif", "Ringkasan: 4 KPI + kalimat Rugi/Untung + grafik harian", async () => {
      const r = rep.ringkasan;
      for (const k of ["omzet", "labaBersih", "kas", "cup"]) assert.ok(r[k], `KPI ${k} hilang`);
      assert.match(r.headline.text, /^(Rugi|Untung) Rp /);
      assert.ok(Array.isArray(r.daily) && r.daily.length > 0);
      assert.ok(r.daily.every((d: any) => typeof d.isClosed === "boolean"));
    });

    await runCase("F8", "Positif", "Target omzet harian via outlets API tercermin di ringkasan", async () => {
      const target = 777000;
      const r = await post("/api/admin/outlets", { action: "update", id: outlet.id, target_revenue_daily: target });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      const after = (await apiJson(reportUrl)).data.ringkasan.omzet.target;
      const before = rep.ringkasan.omzet.target;
      // before = 0 berarti hari ini hari libur kedai: target memang 0.
      if (before > 0) assert.equal(after, target);
      else assert.equal(after, 0);
      assert.equal((await prisma.outlet.findUnique({ where: { id: outlet.id } }))!.target_revenue_daily, target);
    });

    await runCase("F9", "Positif", "Batal order online: status batal, alasan wajib, stok tidak kembali, keluar dari omzet, jadi waste", async () => {
      const list = await apiJson("/api/admin/online/cancel");
      assert.ok(list.data.orders.some((o: any) => o.id === replayTx.id));
      assert.equal((await post("/api/admin/online/cancel", { transactionId: replayTx.id })).status, 400, "tanpa alasan");
      assert.equal((await post("/api/admin/online/cancel", { transactionId: replayTx.id, reason: "  " })).status, 400, "alasan kosong");
      const nonOnline = cashTxIds[0];
      assert.equal((await post("/api/admin/online/cancel", { transactionId: nonOnline, reason: "x" })).status, 400, "hanya Online");
      assert.equal((await post("/api/admin/online/cancel", { transactionId: "tidak-ada", reason: "x" })).status, 404);

      const stock0 = { pack: await stockOf(packMat.id), cup: await stockOf(cupRecipe.raw_material_id) };
      const before = (await apiJson(reportUrl)).data.channels;
      const r = await post("/api/admin/online/cancel", { transactionId: replayTx.id, reason: "Uji e2e: pelanggan batal" });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.equal(r.data.alreadyCancelled, false);
      const t = (await prisma.transaction.findUnique({ where: { id: replayTx.id } }))!;
      assert.equal(t.status, "cancelled");
      assert.equal(t.cancel_reason, "Uji e2e: pelanggan batal");
      assert.ok(t.cancelled_at);
      assert.equal(await stockOf(packMat.id), stock0.pack, "stok kemasan tidak boleh kembali");
      assert.equal(await stockOf(cupRecipe.raw_material_id), stock0.cup, "stok cup tidak boleh kembali");
      const after = (await apiJson(reportUrl)).data.channels;
      assert.equal(before.online.revenue - after.online.revenue, replayTx.total_amount, "omzet harus turun");
      assert.equal(before.online.orders - after.online.orders, 1);
      assert.equal(after.wasteOnline.orders - before.wasteOnline.orders, 1, "harus tercatat sebagai waste");
      assert.equal(after.wasteOnline.packagingCost - before.wasteOnline.packagingCost, PACK_COST);
    });

    await runCase("F10", "Positif", "Batal lagi order yang sama: idempoten, tidak error, tidak dobel", async () => {
      const t0 = (await prisma.transaction.findUnique({ where: { id: replayTx.id } }))!;
      const wasteBefore = (await apiJson(reportUrl)).data.channels.wasteOnline;
      const r = await post("/api/admin/online/cancel", { transactionId: replayTx.id, reason: "alasan lain" });
      assert.equal(r.status, 200);
      assert.equal(r.data.alreadyCancelled, true);
      const t1 = (await prisma.transaction.findUnique({ where: { id: replayTx.id } }))!;
      assert.equal(t1.cancel_reason, t0.cancel_reason);
      assert.equal(t1.cancelled_at?.getTime(), t0.cancelled_at?.getTime());
      assert.deepEqual((await apiJson(reportUrl)).data.channels.wasteOnline, wasteBefore);
    });
  } finally {
    shims.restoreFetch();
    await prisma.$disconnect();

    if (!KEEP_DATA && fs.existsSync(TMP_SNAPSHOT)) {
      fs.copyFileSync(TMP_SNAPSHOT, DB_PATH);
      for (const suffix of ["-wal", "-shm"]) {
        if (fs.existsSync(DB_PATH + suffix)) {
          try {
            fs.unlinkSync(DB_PATH + suffix);
          } catch {}
        }
      }
      fs.unlinkSync(TMP_SNAPSHOT);
      console.log("\n🧹 Database prisma/dev.db dipulihkan ke kondisi sebelum testing.");
    } else if (fs.existsSync(TMP_SNAPSHOT)) {
      fs.unlinkSync(TMP_SNAPSHOT);
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  console.log("\n================================================================");
  console.log(`  HASIL TEST ONLINE E2E: ${passed}/${results.length} LULUS, ${failed} GAGAL`);
  console.log("================================================================");
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
