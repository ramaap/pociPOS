import assert from "node:assert/strict";
import { generateEscPosBuffer, generateReceiptText, type ReceiptData } from "../lib/escpos-printer";
import { rgbaToRaster } from "../lib/online/platform-logo-raster";
import { buildRingkasan, type RingkasanInput } from "../lib/finance/ringkasan";
import { resolveDailyTarget, DEFAULT_DAILY_REVENUE_TARGET } from "../lib/finance/targets";
import { validatePlatform, validatePromo, validatePackaging, validatePriceItems } from "../lib/online/validate";

// --- ringkasan (D3) ---
const base: RingkasanInput = {
  totalRevenue: 1_000_000,
  totalHPP: 400_000,
  totalExpenses: 900_000,
  totalCups: 110,
  paidCups: 100,
  freeCups: 10,
  nota: 80,
  targetTotal: 2_000_000,
  openDays: 6,
  cashPosition: { totalKas: 500_000, kasDiBank: 300_000, kasDiPetiCash: 200_000 },
  timeline: [{ date: "2026-12-07", label: "7 Des", revenue: 0, target: 0, isClosed: true }],
};

// rugi: laba = 1jt - 400rb - 900rb = -300rb; margin/cup 6000; 900rb/6000/6 = 25
const rugi = buildRingkasan(base);
assert.equal(rugi.labaBersih.value, -300_000);
assert.equal(rugi.labaBersih.isProfit, false);
assert.equal(rugi.headline.tone, "rugi");
assert.equal(rugi.headline.cupsPerOpenDay, 25);
assert.equal(rugi.omzet.progressPct, 50);
assert.equal(rugi.kas.total, 500_000);
assert.ok(rugi.headline.text.startsWith("Rugi Rp 300.000 periode ini. Perlu ~25 cup"));
assert.equal(rugi.daily[0].isClosed, true);

// untung
const untung = buildRingkasan({ ...base, totalExpenses: 100_000 });
assert.equal(untung.headline.tone, "untung");
assert.equal(untung.labaBersih.value, 500_000);
assert.equal(untung.headline.cupsPerOpenDay, 3); // ceil(100rb/6000/6)

// paidCups 0 / openDays 0 / margin <= 0 -> null
assert.equal(buildRingkasan({ ...base, paidCups: 0 }).headline.cupsPerOpenDay, null);
assert.equal(buildRingkasan({ ...base, openDays: 0 }).headline.cupsPerOpenDay, null);
const noMargin = buildRingkasan({ ...base, totalHPP: 1_000_000 });
assert.equal(noMargin.headline.cupsPerOpenDay, null);
assert.ok(noMargin.headline.text.endsWith("Margin per cup belum positif."));
assert.equal(buildRingkasan({ ...base, targetTotal: 0 }).omzet.progressPct, 0);

console.log("test-online: ringkasan OK");

// --- target harian (O1 follow-up) ---
assert.equal(resolveDailyTarget(300_000), 300_000);
for (const v of [null, undefined, 0, -5]) assert.equal(resolveDailyTarget(v), DEFAULT_DAILY_REVENUE_TARGET);

// --- validasi API admin online (O2) ---
const plat = { code: "gofood", name: "GoFood", cutPercent: 20, cutFixed: 1000 };
assert.equal(validatePlatform(plat, true).ok, true);
assert.equal(validatePlatform({ ...plat, cutPercent: 120 }, true).ok, false);
assert.equal(validatePlatform({ ...plat, cutPercent: -1 }, true).ok, false);
assert.equal(validatePlatform({ ...plat, cutFixed: -1 }, true).ok, false);
assert.equal(validatePlatform({ ...plat, cutPercent: "" }, true).ok, false); // "" bukan 0
assert.equal(validatePlatform({ ...plat, code: "GoFood" }, true).ok, false);
assert.equal(validatePlatform({ ...plat, code: "a" }, true).ok, false);
assert.equal(validatePlatform({ ...plat, code: "x y" }, true).ok, false);
assert.equal(validatePlatform({ ...plat, code: "" }, false).ok, true); // update: kode diabaikan
assert.equal(validatePlatform({ ...plat, cutPercent: "12.5" }, true).ok, true);

assert.equal(validatePriceItems([{ productId: "p", platformId: "x", price: 15000 }]).ok, true);
assert.equal(validatePriceItems([{ productId: "p", platformId: "x", price: 0 }]).ok, false);
assert.equal(validatePriceItems([]).ok, false);
assert.equal(validatePriceItems([{ productId: "", platformId: "x", price: 1 }]).ok, false);

const promo = { name: "Hemat", discountType: "percent", discountValue: 10 };
assert.equal(validatePromo(promo).ok, true);
assert.equal(validatePromo({ ...promo, discountValue: 101 }).ok, false);
assert.equal(validatePromo({ ...promo, discountType: "amount", discountValue: 0 }).ok, false);
assert.equal(validatePromo({ ...promo, minQty: 0 }).ok, false);
assert.equal(validatePromo({ ...promo, startAt: "2026-12-02T00:00:00Z", endAt: "2026-12-01T00:00:00Z" }).ok, false);
assert.equal(validatePromo({ ...promo, startAt: "bukan-tanggal" }).ok, false);

const pack = { rawMaterialId: "r", quantity: 1, per: "order", unitCost: 0 };
assert.equal(validatePackaging(pack).ok, true);
assert.equal(validatePackaging({ ...pack, quantity: 0 }).ok, false);
assert.equal(validatePackaging({ ...pack, per: "box" }).ok, false);
assert.equal(validatePackaging({ ...pack, unitCost: -1 }).ok, false);
assert.equal(validatePackaging({ ...pack, rawMaterialId: "" }).ok, false);
console.log("test-online: validate OK");

// --- O3: order id, pricing, packaging, payment ---
import { isValidOrderId } from "../lib/online/order-id";
import { priceOnlineCart, computePlatformCut } from "../lib/online/pricing";
import { computePackagingUsage } from "../lib/online/packaging";
import { isCash, isQrisSide, bankAmountOf } from "../lib/finance/payment";
import type { OnlineCartLine, OnlinePromoDTO, PlatformDTO, OnlinePackagingDTO } from "../lib/online/types";

for (const [s, ok] of [["12", false], ["123", true], ["123456", true], ["1234567", false], ["12a", false], ["", false]] as const) assert.equal(isValidOrderId(s), ok, s);

assert.equal(computePlatformCut(50000, 20, 1000), 11000);
assert.equal(computePlatformCut(0, 20, 1000), 0);

const gofood: PlatformDTO = { id: "p1", code: "gofood", name: "GoFood", cutPercent: 20, cutFixed: 1000, logoUrl: null, isActive: true, sortOrder: 0 };
const prices = { p1: { a: 10000, b: 5000 }, p2: { a: 12000 } };
const line = (o: Partial<OnlineCartLine> & { productId: string }): OnlineCartLine => ({ cartItemId: "c" + o.productId, productName: o.productId, quantity: 1, sugarLevel: "normal", ...o });
const mkPromo = (o: Partial<OnlinePromoDTO>): OnlinePromoDTO => ({ id: "x", name: "x", platformId: null, productId: null, discountType: "percent", discountValue: 10, minQty: 1, startAt: null, endAt: null, isActive: true, ...o });
const NOW = Date.parse("2026-12-14T10:00:00Z");

const r0 = priceOnlineCart([line({ productId: "a", quantity: 2 }), line({ productId: "b" })], gofood, prices, [], NOW);
assert.equal(r0.gross, 25000); assert.equal(r0.total, 25000); assert.equal(r0.cutAmount, 6000); assert.equal(r0.net, 19000);
// harga per platform
assert.equal(priceOnlineCart([line({ productId: "a" })], { ...gofood, id: "p2" }, prices, [], NOW).total, 12000);
// promo terbaik, tidak bertumpuk: percent 10% (1000) vs amount 1500 -> 1500; min_qty & platform & tanggal
const ps = [mkPromo({ id: "pc" }), mkPromo({ id: "am", discountType: "amount", discountValue: 1500 }), mkPromo({ id: "q", discountValue: 50, minQty: 5 }), mkPromo({ id: "o", discountValue: 50, platformId: "p2" }), mkPromo({ id: "e", discountValue: 50, endAt: "2026-12-01T00:00:00Z" })];
const r1 = priceOnlineCart([line({ productId: "a" })], gofood, prices, ps, NOW);
assert.equal(r1.lines[0].promoId, "am"); assert.equal(r1.lines[0].unitPrice, 8500); assert.equal(r1.promoDiscount, 1500); assert.equal(r1.total, 8500);
// tanpa harga online -> missing; promo kedai dibuang
const r2 = priceOnlineCart([line({ productId: "zz" }), line({ productId: "a", isPromoFree: true, cartItemId: "free" }), line({ productId: "b", isPromoVoucher: true, cartItemId: "v" })], gofood, prices, [], NOW);
assert.deepEqual(r2.missingPriceProductIds, ["zz"]); assert.deepEqual(r2.droppedPromoItemIds, ["free", "v"]); assert.equal(r2.lines.length, 0);

const pk = (o: Partial<OnlinePackagingDTO>): OnlinePackagingDTO => ({ id: "k", rawMaterialId: "m1", rawMaterialName: "Plastik", unit: "pcs", platformId: null, quantity: 1, per: "order", unitCost: 500, isActive: true, ...o });
const u = computePackagingUsage(
  [{ productName: "Teh A", quantity: 2 }, { productName: "Topping Boba", quantity: 3 }],
  [pk({}), pk({ id: "k2", rawMaterialId: "m2", rawMaterialName: "Sedotan", per: "cup", unitCost: 100 }), pk({ id: "k3", rawMaterialId: "m3", platformId: "p2" }), pk({ id: "k4", rawMaterialId: "m4", isActive: false })],
  "p1"
);
assert.deepEqual(u.deductions.map((d) => [d.rawMaterialId, d.quantity]), [["m1", 1], ["m2", 2]]); // topping bukan cup
assert.equal(u.cost, 500 + 200);

assert.ok(isCash("Cash") && isCash("tunai") && !isCash("Online") && !isCash("QRIS"));
assert.ok(isQrisSide("QRIS") && isQrisSide("Online") && !isQrisSide("Cash"));
assert.equal(bankAmountOf({ payment_method: "Online", total_amount: 100, net_amount: 80 }), 80);
assert.equal(bankAmountOf({ payment_method: "QRIS", total_amount: 100, net_amount: null }), 100);
console.log("test-online: O3 OK");

// --- O4: struk online ---
const rc: ReceiptData = { orderId: "TP-1", outletName: "Kedai A", items: [{ name: "Teh A", quantity: 2, price: 8500, subtotal: 17000 }], totalAmount: 17000, paymentMethod: "Online", timestamp: "2026-12-14T10:00:00Z", outletCode: "A", online: { platformCode: "gofood", platformName: "GoFood", orderId: "123456", logoUrl: null }, cashReceived: 20000, cashChange: 3000, promoVoucher: { code: "V1", title: "Promo", validUntil: "x" } };
const hasSeq = (b: Uint8Array, s: number[]) => b.some((_, i) => s.every((v, j) => b[i + j] === v));
const str = (b: Uint8Array) => Buffer.from(b).toString("latin1");
const on = generateEscPosBuffer(rc), onTxt = generateReceiptText(rc);
for (const [bytes, txt] of [[str(on), "bytes"], [onTxt, "text"]] as const) {
  for (const w of ["#123456", "PESANAN ONLINE", "DIBAYAR VIA", "GOFOOD"]) assert.ok(bytes.includes(w), txt + " " + w);
  for (const w of ["DITERIMA", "KEMBALI", "VOUCHER", "POTONGAN", "KODE", "CUT", "NET"]) assert.ok(!bytes.toUpperCase().includes(w), txt + " no " + w);
}
assert.ok(!hasSeq(on, [0x1b, 0x70]), "no drawer kick");
assert.ok(hasSeq(on, [0x1d, 0x21, 0x33]), "id 4x");
assert.ok(on.indexOf(0x23) < str(on).indexOf("GOFOOD"), "id above platform");
// logo platform: raster GS v 0 dipakai bila ada
const B = [0, 0, 0, 255], Wh = [255, 255, 255, 255], T = [0, 0, 0, 0];
const ras = rgbaToRaster([B, Wh, T, B, B, B, B, B, B].flat(), 9, 1); // hitam,putih,transparan(putih),hitam x6
assert.deepEqual([ras.widthBytes, ras.height, ...ras.data], [2, 1, 0b10011111, 0b10000000]);
// regresi: non-online tetap kick + Diterima/Kembali
const cash: ReceiptData = { ...rc, paymentMethod: "Cash", online: undefined, promoVoucher: undefined };
assert.ok(hasSeq(generateEscPosBuffer(cash), [0x1b, 0x70, 0x00, 0x19, 0xfa]));
assert.ok(str(generateEscPosBuffer(cash)).includes("DITERIMA") && generateReceiptText(cash).includes("KEMBALI") && generateReceiptText(cash).includes("METODE BAYAR"));
// Online tanpa data online (mis. data lama) -> jalur lama
assert.ok(generateReceiptText({ ...rc, online: undefined }).includes("METODE BAYAR"));
console.log("test-online: O4 OK");

// --- O5: laporan per channel ---
import { aggregateOnline, onlineCostByDay, type ReportTx } from "../lib/online/report";
type RItem = { quantity: number; product: { name: string }; hpp: number };
const it = (name: string, quantity: number, hpp = 3000): RItem => ({ quantity, product: { name }, hpp });
const tx = (o: Partial<ReportTx> & { items: RItem[]; day?: string }): ReportTx & { items: RItem[]; day: string } => ({ payment_method: "Online", total_amount: 0, status: "completed", day: "d1", ...o });
const txs = [
  tx({ payment_method: "Cash", total_amount: 10000, items: [it("Teh", 2), it("Topping Boba", 1, 1000)] }),
  tx({ platform_code: "gofood", platform_name: "GoFood", total_amount: 20000, gross_amount: 22000, promo_discount: 2000, platform_cut_amount: 5000, net_amount: 15000, packaging_cost: 500, items: [it("Teh", 2)] }),
  tx({ platform_code: "gofood", platform_name: "GoFood", total_amount: 11000, platform_cut_amount: 3200, net_amount: 7800, packaging_cost: 500, items: [it("Teh", 1)], day: "d2" }),
  tx({ platform_code: "grabfood", platform_name: "GrabFood", total_amount: 30000, net_amount: 24000, packaging_cost: 700, items: [it("Teh", 3)] }),
  tx({ status: "cancelled", platform_code: "gofood", total_amount: 99000, net_amount: 80000, packaging_cost: 400, items: [it("Teh", 2)], day: "d2" }),
];
const hppOf = (i: RItem) => i.hpp;
const ch = aggregateOnline(txs, hppOf);
assert.deepEqual(ch.offline, { orders: 1, cups: 2, revenue: 10000 }); // topping bukan cup
assert.deepEqual(ch.online, { orders: 3, cups: 6, gross: 63000, promoDiscount: 2000, revenue: 61000, cut: 14200, net: 46800, packagingCost: 1700 });
assert.deepEqual(ch.wasteOnline, { orders: 1, hpp: 6000, packagingCost: 400 }); // batal bukan omzet
assert.deepEqual(ch.platforms.map((p) => [p.code, p.orders, p.cups, p.revenue, p.cut, p.net, p.avgOrder, p.hpp, p.packagingCost]), [
  ["grabfood", 1, 3, 30000, 6000, 24000, 30000, 9000, 700], // cut = omzet - net snapshot
  ["gofood", 2, 3, 31000, 8200, 22800, 15500, 9000, 1000],
]);
assert.equal(ch.offline.revenue + ch.online.revenue, 71000); // == totalRevenue transaksi aktif
const days = onlineCostByDay(txs, hppOf, (t) => (t as { day: string }).day);
assert.deepEqual([...days], [["d1", 11000], ["d2", 3200 + 6400]]);
console.log("test-online: O5 OK");

// --- O6: selisih closing + aturan batal ---
import { buildOnlineCounts, summarizeOnlineCounts, decideCancel } from "../lib/online/closing";
const oc = buildOnlineCounts({ gofood: 12, grab: 3, hacker: 9 }, { gofood: 11, grab: 3, shopee: 0 });
assert.ok(oc.ok);
if (oc.ok) {
  assert.deepEqual(oc.counts, { gofood: { actual: 12, system: 11, diff: 1 }, grab: { actual: 3, system: 3, diff: 0 } }); // kode asing/belum diisi tidak disimpan
  assert.equal(summarizeOnlineCounts(oc.counts, { gofood: "GoFood", grab: "GrabFood" }), "[Online] GoFood 12/11 (+1), GrabFood 3/3 (0)");
}
assert.equal(buildOnlineCounts({ gofood: 2 }, { gofood: 3 }).ok && (buildOnlineCounts({ gofood: 2 }, { gofood: 3 }) as { counts: Record<string, { diff: number }> }).counts.gofood.diff, -1);
for (const bad of [-1, 1.5, "3", null]) assert.equal(buildOnlineCounts({ gofood: bad }, { gofood: 1 }).ok, false);
assert.deepEqual(decideCancel({ payment_method: "Online", status: "completed" }, " pelanggan batal "), { action: "cancel" });
assert.deepEqual(decideCancel({ payment_method: "Online", status: "cancelled" }, ""), { action: "already" }); // idempoten
assert.deepEqual(decideCancel({ payment_method: "Cash", status: "completed" }, "x"), { action: "reject", status: 400, error: "Hanya pesanan Online yang bisa dibatalkan" });
assert.equal((decideCancel({ payment_method: "Online", status: "completed" }, "  ") as { status: number }).status, 400);
assert.equal((decideCancel(null, "x") as { status: number }).status, 404);
import { timelineWindow } from "../lib/finance/period";
const L = new Date("2026-12-01T00:00:00+07:00");
const N = new Date("2026-12-15T10:00:00+07:00");
assert.deepEqual([timelineWindow("today", 1, N, L).days, timelineWindow("yesterday", 1, N, L).days, timelineWindow("7d", 7, N, L).days, timelineWindow("30d", 30, N, L).days, timelineWindow("all", 30, N, L).days, timelineWindow("x", 5, N, L).days], [1, 1, 7, 30, 15, 5]);
assert.equal(timelineWindow("yesterday", 1, N, L).end.getTime(), N.getTime() - 86400000);
assert.equal(timelineWindow("today", 1, N, L).end, N);
assert.equal(timelineWindow("all", 30, L, L).days, 1); // min 1
console.log("test-online: O6 OK");
