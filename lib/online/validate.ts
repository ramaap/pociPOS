// Validasi input API admin online. Murni, tanpa DB.
export const PLATFORM_CODE_REGEX = /^[a-z0-9_-]{2,20}$/;
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
// Tolak "", null, boolean (Number("") = 0 lolos diam-diam).
const num = (v: unknown): number =>
  typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
const optId = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

export interface PlatformInput { code: string; name: string; cutPercent: number; cutFixed: number; logoUrl: string | null; sortOrder: number; }
export function validatePlatform(b: Record<string, unknown>, requireCode: boolean): Result<PlatformInput> {
  const code = typeof b.code === "string" ? b.code.trim() : "";
  if (requireCode && !PLATFORM_CODE_REGEX.test(code)) return fail("Kode platform: huruf kecil/angka/-/_, 2-20 karakter");
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name) return fail("Nama platform wajib diisi");
  const cutPercent = num(b.cutPercent);
  if (!(cutPercent >= 0 && cutPercent <= 100)) return fail("Potongan persen harus 0-100");
  const cutFixed = num(b.cutFixed);
  if (!(cutFixed >= 0)) return fail("Potongan tetap harus >= 0");
  const sortOrder = b.sortOrder === undefined || b.sortOrder === "" ? 0 : num(b.sortOrder);
  if (!Number.isInteger(sortOrder)) return fail("Urutan harus bilangan bulat");
  const logoUrl = typeof b.logoUrl === "string" && b.logoUrl.trim() ? b.logoUrl.trim() : null;
  return { ok: true, value: { code, name, cutPercent, cutFixed, logoUrl, sortOrder } };
}

export interface PriceItem { productId: string; platformId: string; price: number; }
export function validatePriceItems(items: unknown): Result<PriceItem[]> {
  if (!Array.isArray(items) || items.length === 0) return fail("items kosong");
  const out: PriceItem[] = [];
  for (const it of items as Record<string, unknown>[]) {
    const productId = optId(it?.productId), platformId = optId(it?.platformId), price = num(it?.price);
    if (!productId || !platformId) return fail("productId/platformId wajib");
    if (!(price > 0)) return fail("Harga online harus > 0");
    out.push({ productId, platformId, price });
  }
  return { ok: true, value: out };
}

export interface PromoInput { name: string; platformId: string | null; productId: string | null; discountType: "percent" | "amount"; discountValue: number; minQty: number; startAt: Date | null; endAt: Date | null; notes: string | null; }
export function validatePromo(b: Record<string, unknown>): Result<PromoInput> {
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name) return fail("Nama promo wajib diisi");
  if (b.discountType !== "percent" && b.discountType !== "amount") return fail("Tipe diskon: percent atau amount");
  const discountValue = num(b.discountValue);
  if (b.discountType === "percent" ? !(discountValue > 0 && discountValue <= 100) : !(discountValue > 0))
    return fail(b.discountType === "percent" ? "Diskon persen harus 0-100" : "Diskon nominal harus > 0");
  const minQty = b.minQty === undefined || b.minQty === "" ? 1 : num(b.minQty);
  if (!Number.isInteger(minQty) || minQty < 1) return fail("Min qty harus bilangan bulat >= 1");
  const date = (v: unknown) => (typeof v === "string" && v ? new Date(v) : null);
  const startAt = date(b.startAt), endAt = date(b.endAt);
  if ((startAt && isNaN(+startAt)) || (endAt && isNaN(+endAt))) return fail("Tanggal tidak valid");
  if (startAt && endAt && !(startAt < endAt)) return fail("Mulai harus sebelum selesai");
  const notes = typeof b.notes === "string" && b.notes.trim() ? b.notes.trim() : null;
  return { ok: true, value: { name, platformId: optId(b.platformId), productId: optId(b.productId), discountType: b.discountType, discountValue, minQty, startAt, endAt, notes } };
}

export interface PackagingInput { rawMaterialId: string; platformId: string | null; quantity: number; per: "order" | "cup"; unitCost: number; }
export function validatePackaging(b: Record<string, unknown>): Result<PackagingInput> {
  const rawMaterialId = optId(b.rawMaterialId);
  if (!rawMaterialId) return fail("Bahan kemasan wajib dipilih");
  const quantity = num(b.quantity);
  if (!(quantity > 0)) return fail("Qty harus > 0");
  if (b.per !== "order" && b.per !== "cup") return fail("Per: order atau cup");
  const unitCost = num(b.unitCost);
  if (!(unitCost >= 0)) return fail("Biaya per unit harus >= 0");
  return { ok: true, value: { rawMaterialId, platformId: optId(b.platformId), quantity, per: b.per, unitCost } };
}
